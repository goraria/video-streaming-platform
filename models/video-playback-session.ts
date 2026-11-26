import "server-only"
import { sql } from "drizzle-orm"
import { getDatabase } from "@/database"
import { rawCheckVideoAccess, rawIsHiddenVideoError, rawVideoRows, rawVideoError, rawEnqueueVideoEvent, type VideoActor } from "@/models/index"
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
    sql`SELECT id,extract(epoch FROM now()-created_at)*1000 AS elapsed_ms FROM video_playback_session WHERE id=${sessionId}::uuid AND video_id=${id}::uuid AND user_id=${actor.id}::uuid AND expires_at>now()`
  )
  if (!s) rawVideoError(404, "playback_session_not_found")
  if (p.rebufferMs > Number(s.elapsed_ms) + 1000)
    rawVideoError(400, "invalid_playback_metrics")
  await getDatabase().execute(
    sql`INSERT INTO video_delivery_outbox(id,video_id,kind,version,payload) VALUES(${crypto.randomUUID()}::uuid,${id}::uuid,${"qoe:" + sessionId},1,${JSON.stringify(p)}::jsonb) ON CONFLICT(video_id,kind,version) DO NOTHING`
  )
  return { recorded: true }
}
import { playbackCredit, viewThreshold } from "@/utils/gorbox-policy"
export async function rawStartVideoPlayback(id: string, actor: VideoActor | null) {
  const delivery = await rawGetVideoDelivery(id, actor)
  const sessionId = crypto.randomUUID()
  await getDatabase().execute(
    sql`INSERT INTO video_playback_session(id,video_id,user_id) VALUES (${sessionId}::uuid,${id}::uuid,${actor?.id ?? null}::uuid)`
  )
  const [progress] = actor
    ? await rawVideoRows(
        sql`SELECT last_position_seconds AS position,completed FROM watch_history WHERE user_id=${actor.id}::uuid AND video_id=${id}::uuid`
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
      sql`SELECT *,extract(epoch FROM clock_timestamp()-touched_at)::float AS elapsed FROM video_playback_session WHERE id=${sessionId}::uuid AND video_id=${id}::uuid AND expires_at>now() FOR UPDATE`,
      tx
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
        sql`INSERT INTO video_view_dedup(video_id,user_id) VALUES (${id}::uuid,${actor.id}::uuid) ON CONFLICT DO NOTHING RETURNING video_id`,
        tx
      )
      counted = true
      if (inserted.length) {
        await tx.execute(
          sql`UPDATE video SET view_count=view_count+1 WHERE id=${id}::uuid`
        )
        await rawEnqueueVideoEvent(
          tx,
          id,
          "view:" + actor.id + ":" + new Date().toISOString().slice(0, 10),
          1
        )
      }
    }
    await tx.execute(
      sql`UPDATE video_playback_session SET position=${position},credited=${credited},sequence=${p.sequence},counted=${counted},touched_at=clock_timestamp() WHERE id=${sessionId}::uuid`
    )
    const creditDelta = Math.max(
      0,
      Math.floor(credited) - Math.floor(Number(s.credited))
    )
    if (actor)
      await tx.execute(
        sql`INSERT INTO watch_history(user_id,video_id,last_position_seconds,watched_seconds,completed) VALUES (${actor.id}::uuid,${id}::uuid,${Math.floor(position)},${creditDelta},${position >= v.duration * 0.95}) ON CONFLICT(user_id,video_id) DO UPDATE SET last_position_seconds=EXCLUDED.last_position_seconds,watched_seconds=LEAST(2147483647,watch_history.watched_seconds::bigint+EXCLUDED.watched_seconds),completed=EXCLUDED.completed,last_watched_at=now(),updated_at=now()`
      )
    return { data: { position, credited, counted } }
  })
}
export async function rawListVideoHistory(actor: VideoActor) {
  const rows = await rawVideoRows(
    sql`SELECT h.*,v.title,c.name AS channel_name FROM watch_history h JOIN video v ON v.id=h.video_id JOIN channel c ON c.id=v.channel_id WHERE h.user_id=${actor.id}::uuid AND v.deleted_at IS NULL ORDER BY h.last_watched_at DESC LIMIT 100`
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
    await tx.execute(
      sql`DELETE FROM watch_history WHERE user_id=${actor.id}::uuid`
    )
    await tx.execute(
      sql`DELETE FROM video_playback_session WHERE user_id=${actor.id}::uuid`
    )
  })
  return { deleted: true }
}
