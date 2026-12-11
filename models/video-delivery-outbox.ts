import "server-only"
import { and, asc, eq, exists, isNotNull, isNull, lt, lte, or, sql } from "drizzle-orm"
import { videosTable as videos, videoAssetsTable as assets, channelsTable as channels, userTable as users, videoPlaybackSessionsTable as sessions, videoDeliveryOutboxTable as outbox, videoViewDedupTable as dedup, watchHistoryTable as history } from "@/database/schema"
import { getDatabase } from "@/database"
import { rawVideoRows, rawVideoSelection, rawEnqueueVideoEvent, rawPubliclyPlayable } from "@/models/index"
import { rawVideoPlatform } from "@/services/gorbox-platform"
import { appUrl } from "@/utils/environment"
import { rawReconcileVideoProcessing } from "@/models/video"
export async function rawDispatchVideoEvents() {
  await rawReconcileVideoProcessing()
  await getDatabase().delete(sessions).where(lt(sessions.expiresAt,sql`now()`))
  await getDatabase().delete(dedup).where(lt(dedup.day,sql`current_date-31`))
  await getDatabase().delete(history).where(lt(history.lastWatchedAt,sql`now()-interval '180 days'`))
  await getDatabase().transaction(async (tx) => {
    const selected = tx.$with("due").as(tx.select({id:videos.id}).from(videos).where(and(eq(videos.visibility,"scheduled"),eq(videos.status,"ready"),
      or(isNotNull(videos.mediaAssetId),exists(tx.select({id:assets.id}).from(assets).where(and(eq(assets.videoId,videos.id),eq(assets.status,"ready"),sql`${assets.metadata}->>'source'='external-hls'`)))),
      lte(videos.scheduledAt,sql`now()`),isNull(videos.deletedAt)))
      .orderBy(asc(videos.scheduledAt),asc(videos.id)).limit(20).for("update",{skipLocked:true}))
    const due = await tx.with(selected).update(videos).set({visibility:"public",publishedAt:sql`now()`,version:sql`${videos.version}+1`})
      .from(selected).where(eq(videos.id,selected.id)).returning({id:videos.id,version:videos.version})
    for (const v of due)
      await rawEnqueueVideoEvent(tx, String(v.id), "publish", Number(v.version))
  })
  const lease = crypto.randomUUID()
  const database = getDatabase()
  const picked = database.$with("picked").as(database.select({id:outbox.id}).from(outbox).where(and(isNull(outbox.completedAt),lt(outbox.attempts,20),
    lte(outbox.availableAt,sql`now()`),or(isNull(outbox.leaseUntil),lt(outbox.leaseUntil,sql`now()`))))
    .orderBy(asc(outbox.availableAt),asc(outbox.id)).limit(1).for("update",{skipLocked:true}))
  const [job] = await rawVideoRows(database.with(picked).update(outbox).set({leaseId:lease,leaseUntil:sql`now()+interval '90 seconds'`,attempts:sql`${outbox.attempts}+1`})
    .from(picked).where(eq(outbox.id,picked.id)).returning(rawVideoSelection(outbox)))
  if (!job) return { claimed: 0, delivered: 0 }
  try {
    const [v] = await rawVideoRows(
      database.select({...rawVideoSelection(videos),channel_visibility:channels.visibility,external_user_id:users.externalUserId,owner_name:users.name,owner_email:users.email})
        .from(videos).innerJoin(channels,eq(channels.id,videos.channelId)).innerJoin(users,eq(users.id,channels.ownerUserId)).where(eq(videos.id,String(job.video_id)))
    )
    let stage = Number(job.checkpoint),
      cursor = job.notification_cursor
    if (stage === 0) {
      await rawVideoPlatform("insight", "/insight/video/event", {
        idempotencyKey: job.id,
        resourceId: job.video_id,
        name: String(job.kind).startsWith("qoe:")
          ? "video.qoe"
          : String(job.kind).startsWith("view")
            ? "video.view"
            : "video." + job.kind,
        occurredAt: new Date(
          String(job.created_at ?? new Date().toISOString())
        ).toISOString(),
        ...(String(job.kind).startsWith("qoe:") ? { qoe: job.payload } : {}),
      })
      stage = /^(view:|qoe:)/.test(String(job.kind)) ? 3 : 1
    } else if (stage === 1) {
      const visible =
        v && rawPubliclyPlayable(v as never) && v.visibility === "public"
      await rawVideoPlatform("discovery", "/discovery/sync", [
        {
          id: job.id,
          resourceType: "video",
          resourceId: job.video_id,
          revision: Number(v?.version ?? job.version),
          operation: visible ? "upsert" : "delete",
          ...(visible
            ? {
                document: {
                  title: String(v.title).slice(0, 500),
                  content: String(v.description ?? "").slice(0, 50000),
                  visibility: "private",
                  sourceCreatedAt: new Date(String(v.created_at)).toISOString(),
                  sourceUpdatedAt: new Date(String(v.updated_at)).toISOString(),
                },
              }
            : {}),
        },
      ])
      stage = 2
    } else if (stage === 2) {
      if (v && ["publish", "processed"].includes(String(job.kind)))
        await rawVideoPlatform("notification", "/notification/event", {
          recipientExternalUserId: v.external_user_id,
          recipientProfile: { name: v.owner_name, email: v.owner_email },
          deduplicationKey: job.id,
          type: "video.published",
          title: "Video publication updated",
          body: "Open GorBox studio to review the publication.",
          actionUrl: "/studio",
          resourceType: "video",
          resourceId: job.video_id,
          channels: [],
          payload: {},
        })
      if (
        v &&
        job.kind === "publish" &&
        rawPubliclyPlayable(v as never) &&
        v.visibility === "public"
      ) {
        const recipients = await rawVideoPlatform<{
          data: Array<{
            id: string
            subject: string
            name: string
            email: string
          }>
          nextCursor: string | null
        }>("resource", "/resource/video/subscriber", {
          channelId: v.channel_id,
          cursor: cursor ?? null,
        })
        await Promise.all(
          recipients.data.map((r) =>
            rawVideoPlatform("notification", "/notification/event", {
              recipientExternalUserId: r.subject,
              recipientProfile: { name: r.name, email: r.email },
              deduplicationKey:
                "gorbox:" +
                v.id +
                ":" +
                new Date(String(v.published_at)).toISOString() +
                ":" +
                r.id,
              type: "video.channel",
              title: "New channel video",
              body: "A channel you follow has published a video. Open GorBox to watch.",
              actionUrl: new URL("/watch?id=" + v.id, appUrl).href,
              resourceType: "video",
              resourceId: v.id,
              channels: ["email", "push", "web_push"],
              payload: {},
            })
          )
        )
        cursor = recipients.nextCursor
        if (!cursor) stage = 3
      } else stage = 3
    }
    await database.update(outbox).set({checkpoint:stage,notificationCursor:cursor?String(cursor):null,attempts:0,leaseId:null,leaseUntil:null,
      completedAt:stage===3?new Date():null,error:null}).where(and(eq(outbox.id,String(job.id)),eq(outbox.leaseId,lease)))
    return { claimed: 1, delivered: stage === 3 ? 1 : 0 }
  } catch {
    await database.update(outbox).set({error:"platform_unavailable",availableAt:sql`now()+${Math.min(3600,2**Number(job.attempts))}*interval '1 second'`,leaseId:null,leaseUntil:null})
      .where(and(eq(outbox.id,String(job.id)),eq(outbox.leaseId,lease)))
    return { claimed: 1, delivered: 0, failed: 1 }
  }
}
