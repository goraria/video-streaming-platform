import { and, eq, sql } from "drizzle-orm"

import { database } from "@/database"
import {
  videoDailyStatsTable,
  videoViewEventsTable,
  watchHistoryTable,
} from "@/database/schema"
import { CrudError, type CrudActor } from "@/database/crud"
import type { VideoPlaybackInput } from "@/schemas/video-playback"
import { getPublicVideoById } from "@/services/videos"

const qualifiedViewSeconds = 120

function integerSeconds(value: number) {
  return Math.max(0, Math.floor(value))
}

function completionPercent(positionSeconds: number, durationSeconds: number | null) {
  if (!durationSeconds) return 0
  return Math.min(100, Math.max(0, (positionSeconds / durationSeconds) * 100))
}

async function requirePublicVideo(videoId: string) {
  try {
    await getPublicVideoById(videoId)
  } catch (error) {
    if (error instanceof Error && error.message === "invalid_video_id") {
      throw new CrudError(400, "invalid_video_id", "video id is invalid")
    }
    if (error instanceof Error && error.message === "video_not_found") {
      throw new CrudError(404, "video_not_found", "Video was not found")
    }
    throw error
  }
}

export async function recordVideoView(
  videoId: string,
  input: VideoPlaybackInput,
) {
  await requirePublicVideo(videoId)

  const watchedSeconds = integerSeconds(input.watchedSeconds)
  if (watchedSeconds < qualifiedViewSeconds) {
    return { counted: false, reason: "watch_threshold_not_met" as const }
  }

  const now = new Date()
  const date = now.toISOString().slice(0, 10)
  const positionSeconds = integerSeconds(input.positionSeconds)

  const counted = await database.transaction(async (transaction) => {
    const idempotencyKey = `${videoId}:${input.sessionId}`
    await transaction.execute(
      sql`SELECT pg_advisory_xact_lock(hashtext(${idempotencyKey}))`,
    )

    const [existing] = await transaction
      .select({ id: videoViewEventsTable.id })
      .from(videoViewEventsTable)
      .where(
        and(
          eq(videoViewEventsTable.videoId, videoId),
          eq(videoViewEventsTable.sessionId, input.sessionId),
        ),
      )
      .limit(1)

    if (existing) return false

    await transaction.insert(videoViewEventsTable).values({
      videoId,
      userId: null,
      sessionId: input.sessionId,
      startedAt: new Date(now.getTime() - watchedSeconds * 1_000),
      endedAt: now,
      watchSeconds: watchedSeconds,
      completionPercent: completionPercent(
        positionSeconds,
        input.durationSeconds,
      ),
      source: "watch",
    })

    await transaction
      .insert(videoDailyStatsTable)
      .values({
        videoId,
        date,
        views: 1,
        uniqueViewers: 0,
        watchSeconds: watchedSeconds,
      })
      .onConflictDoUpdate({
        target: [videoDailyStatsTable.videoId, videoDailyStatsTable.date],
        set: {
          views: sql`${videoDailyStatsTable.views} + 1`,
          watchSeconds: sql`${videoDailyStatsTable.watchSeconds} + ${watchedSeconds}`,
        },
      })

    return true
  })

  return counted
    ? { counted: true }
    : { counted: false, reason: "already_counted" as const }
}

export async function recordWatchProgress(
  actor: CrudActor,
  videoId: string,
  input: VideoPlaybackInput,
) {
  await requirePublicVideo(videoId)

  const now = new Date()
  const positionSeconds = integerSeconds(input.positionSeconds)
  const watchedSeconds = integerSeconds(input.watchedSeconds)
  const completed =
    input.durationSeconds !== null &&
    input.durationSeconds > 0 &&
    positionSeconds / input.durationSeconds >= 0.9

  const [history] = await database
    .insert(watchHistoryTable)
    .values({
      userId: actor.userId,
      videoId,
      lastPositionSeconds: positionSeconds,
      watchedSeconds,
      completed,
      lastWatchedAt: now,
    })
    .onConflictDoUpdate({
      target: [watchHistoryTable.userId, watchHistoryTable.videoId],
      set: {
        lastPositionSeconds: positionSeconds,
        watchedSeconds: sql`GREATEST(${watchHistoryTable.watchedSeconds}, ${watchedSeconds})`,
        completed: sql`${watchHistoryTable.completed} OR ${completed}`,
        lastWatchedAt: now,
        updatedAt: now,
      },
    })
    .returning()

  return history
}
