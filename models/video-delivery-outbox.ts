import "server-only"
import { sql } from "drizzle-orm"
import { getDatabase } from "@/database"
import { rawVideoRows, rawEnqueueVideoEvent, rawPubliclyPlayable } from "@/models/index"
import { rawVideoPlatform } from "@/services/gorbox-platform"
import { appUrl } from "@/utils/environment"
import { rawReconcileVideoProcessing } from "@/models/video"
export async function rawDispatchVideoEvents() {
  await rawReconcileVideoProcessing()
  await getDatabase().execute(
    sql`DELETE FROM video_playback_session WHERE expires_at<now()`
  )
  await getDatabase().execute(
    sql`DELETE FROM video_view_dedup WHERE day<current_date-31`
  )
  await getDatabase().execute(
    sql`DELETE FROM watch_history WHERE last_watched_at<now()-interval '180 days'`
  )
  await getDatabase().transaction(async (tx) => {
    const due = await rawVideoRows(
      sql`WITH due AS(SELECT id FROM video WHERE visibility='scheduled' AND status='ready' AND (media_asset_id IS NOT NULL OR EXISTS(SELECT 1 FROM video_asset hls WHERE hls.video_id=video.id AND hls.status='ready' AND hls.metadata->>'source'='external-hls')) AND scheduled_at<=now() AND deleted_at IS NULL ORDER BY scheduled_at,id FOR UPDATE SKIP LOCKED LIMIT 20) UPDATE video v SET visibility='public',published_at=now(),version=version+1 FROM due WHERE v.id=due.id RETURNING v.id,v.version`,
      tx
    )
    for (const v of due)
      await rawEnqueueVideoEvent(tx, String(v.id), "publish", Number(v.version))
  })
  const lease = crypto.randomUUID()
  const [job] = await rawVideoRows(
    sql`WITH picked AS(SELECT id FROM video_delivery_outbox WHERE completed_at IS NULL AND attempts<20 AND available_at<=now() AND (lease_until IS NULL OR lease_until<now()) ORDER BY available_at,id FOR UPDATE SKIP LOCKED LIMIT 1) UPDATE video_delivery_outbox o SET lease_id=${lease}::uuid,lease_until=now()+interval '90 seconds',attempts=attempts+1 FROM picked WHERE o.id=picked.id RETURNING o.*`
  )
  if (!job) return { claimed: 0, delivered: 0 }
  try {
    const [v] = await rawVideoRows(
      sql`SELECT v.*,c.visibility AS channel_visibility,u.external_user_id,u.name AS owner_name,u.email AS owner_email FROM video v JOIN channel c ON c.id=v.channel_id JOIN "user" u ON u.id=c.owner_user_id WHERE v.id=${job.video_id}::uuid`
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
    await getDatabase().execute(
      sql`UPDATE video_delivery_outbox SET checkpoint=${stage},notification_cursor=${cursor ?? null}::uuid,attempts=0,lease_id=NULL,lease_until=NULL,completed_at=${stage === 3 ? new Date().toISOString() : null}::timestamptz,error=NULL WHERE id=${job.id}::uuid AND lease_id=${lease}::uuid`
    )
    return { claimed: 1, delivered: stage === 3 ? 1 : 0 }
  } catch {
    await getDatabase().execute(
      sql`UPDATE video_delivery_outbox SET error='platform_unavailable',available_at=now()+${Math.min(3600, 2 ** Number(job.attempts))}*interval '1 second',lease_id=NULL,lease_until=NULL WHERE id=${job.id}::uuid AND lease_id=${lease}::uuid`
    )
    return { claimed: 1, delivered: 0, failed: 1 }
  }
}
