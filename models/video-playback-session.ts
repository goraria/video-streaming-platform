import "server-only"
import { and, desc, eq, gt, isNull, sql } from "drizzle-orm"
import { videosTable as videos, channelsTable as channels, videoPlaybackSessionsTable as sessions, videoDeliveryOutboxTable as outbox, videoViewDedupTable as dedup, watchHistoryTable as history } from "@/database/schema"
import { getDatabase } from "@/database"
import { rawCheckVideoAccess, rawIsHiddenVideoError, rawVideoRows, rawVideoSelection, rawVideoError, rawEnqueueVideoEvent, type VideoActor } from "@/models/index"
import { rawGetVideoDelivery } from "@/models/video"
import { heartbeatInput, playbackQoeInput } from "@/schemas/gorbox"
export async function rawRecordVideoQoe(
  id: string,
  sessionId: string,
  actor: VideoActor,
  raw: unknown
) {
  const p = playbackQoeInput.parse(raw)
  await rawCheckVideoAccess(id, actor)
  const [s] = await rawVideoRows(
    getDatabase().select({id: sessions.id, elapsed_ms: sql`extract(epoch FROM now()-${sessions.createdAt})*1000`})
      .from(sessions).where(and(eq(sessions.id, sessionId), eq(sessions.videoId, id), eq(sessions.userId, actor.id), gt(sessions.expiresAt, sql`now()`)))
  )
  if (!s) rawVideoError(404, "playback_session_not_found")
  if (p.rebufferMs > Number(s.elapsed_ms) + 1000)
    rawVideoError(400, "invalid_playback_metrics")
  await getDatabase().insert(outbox).values({id: crypto.randomUUID(), videoId: id, kind: "qoe:"+sessionId, version:1, payload:p})
    .onConflictDoNothing({target:[outbox.videoId,outbox.kind,outbox.version]})
  return { recorded: true }
}
import { playbackCredit, viewThreshold } from "@/utils/gorbox-policy"
export async function rawStartVideoPlayback(id: string, actor: VideoActor | null) {
  const delivery = await rawGetVideoDelivery(id, actor)
  const sessionId = crypto.randomUUID()
  await getDatabase().insert(sessions).values({id:sessionId,videoId:id,userId:actor?.id??null})
  const [progress] = actor
    ? await rawVideoRows(
        getDatabase().select({position:history.lastPositionSeconds, completed:history.completed}).from(history)
          .where(and(eq(history.userId,actor.id),eq(history.videoId,id)))
      )
    : []
  return {
    data: {
      sessionId,
      ...delivery,
      position: progress?.completed ? 0 : Number(progress?.position ?? 0),
    },
  }
}
export async function rawHeartbeatVideoPlayback(
  id: string,
  sessionId: string,
  actor: VideoActor | null,
  raw: unknown
) {
  const p = heartbeatInput.parse(raw)
  return getDatabase().transaction(async (tx) => {
    const v = await rawCheckVideoAccess(id, actor, false, tx)
    const [s] = await rawVideoRows<{
      user_id: string | null
      position: number
      sequence: number
      credited: number
      counted: boolean
      elapsed: number
    }>(
      tx.select({...rawVideoSelection(sessions),elapsed:sql`extract(epoch FROM clock_timestamp()-${sessions.touchedAt})::float`})
        .from(sessions).where(and(eq(sessions.id,sessionId),eq(sessions.videoId,id),gt(sessions.expiresAt,sql`now()`))).for("update")
    )
    if (!s || s.user_id !== (actor?.id ?? null))
      rawVideoError(404, "playback_session_not_found")
    if (p.sequence <= s.sequence) return { data: { duplicate: true } }
    const position = Math.min(p.position, v.duration)
    const credited =
      Number(s.credited) +
      playbackCredit({
        duration: v.duration,
        position,
        previousPosition: Number(s.position),
        elapsed: Number(s.elapsed),
        playing: p.playing,
        sequence: p.sequence,
        previousSequence: s.sequence,
      })
    let counted = s.counted
    if (actor && !counted && credited >= viewThreshold(v.duration)) {
      const inserted = await rawVideoRows(
        tx.insert(dedup).values({videoId:id,userId:actor.id}).onConflictDoNothing().returning({video_id:dedup.videoId})
      )
      counted = true
      if (inserted.length) {
        await tx.update(videos).set({viewCount:sql`${videos.viewCount}+1`}).where(eq(videos.id,id))
        await rawEnqueueVideoEvent(
          tx,
          id,
          "view:" + actor.id + ":" + new Date().toISOString().slice(0, 10),
          1
        )
      }
    }
    await tx.update(sessions).set({position,credited,sequence:p.sequence,counted,touchedAt:sql`clock_timestamp()`}).where(eq(sessions.id,sessionId))
    const creditDelta = Math.max(
      0,
      Math.floor(credited) - Math.floor(Number(s.credited))
    )
    if (actor)
      await tx.insert(history).values({userId:actor.id,videoId:id,lastPositionSeconds:Math.floor(position),watchedSeconds:creditDelta,completed:position>=v.duration*0.95})
        .onConflictDoUpdate({target:[history.userId,history.videoId],set:{lastPositionSeconds:Math.floor(position),
          watchedSeconds:sql`least(2147483647,${history.watchedSeconds}::bigint+${creditDelta})`,
          completed:position>=v.duration*0.95,lastWatchedAt:sql`now()`,updatedAt:sql`now()`}})
    return { data: { position, credited, counted } }
  })
}
export async function rawListVideoHistory(actor: VideoActor) {
  const rows = await rawVideoRows(
    getDatabase().select({...rawVideoSelection(history),title:videos.title,channel_name:channels.name}).from(history)
      .innerJoin(videos,eq(videos.id,history.videoId)).innerJoin(channels,eq(channels.id,videos.channelId))
      .where(and(eq(history.userId,actor.id),isNull(videos.deletedAt))).orderBy(desc(history.lastWatchedAt)).limit(100)
  )
  const data = []
  for (const row of rows) {
    try {
      await rawCheckVideoAccess(String(row.video_id), actor)
      data.push(row)
    } catch (error) {
      if (!rawIsHiddenVideoError(error)) throw error
    }
  }
  return { data }
}
export async function rawClearVideoHistory(actor: VideoActor) {
  await getDatabase().transaction(async (tx) => {
    await tx.delete(history).where(eq(history.userId,actor.id))
    await tx.delete(sessions).where(eq(sessions.userId,actor.id))
  })
  return { deleted: true }
}
