import { beforeAll, afterAll, expect, it, vi } from "vitest"
import { sql, type SQL } from "drizzle-orm"
import { formatVideoValue } from "@/utils/video-formatter"
const upstream = vi.hoisted(() => ({
  resourceId: "",
  owner: "",
  status: "ready",
  duration: 45,
  removedResourceIds: [] as string[],
}))
vi.mock("@/services/gorbox-platform", () => ({
  rawVideoPlatform: vi.fn(
    async (
      domain: string,
      path: string,
      body: { ownerExternalUserId?: string }
    ) => {
      if (domain === "insightPolicy")
        return {
          removedResourceIds: upstream.removedResourceIds,
          restrictedSubjects: [],
        }
      if (domain === "media") {
        if (body.ownerExternalUserId !== upstream.owner)
          throw Object.assign(new Error("media_asset_not_found"), {
            status: 404,
          })
        if (path.endsWith("delivery"))
          return {
            url: "https://storage.example.invalid/signed-test",
            expiresIn: 120,
            contentType: "video/mp4",
          }
        return {
          resourceId: upstream.resourceId,
          status: upstream.status,
          duration: upstream.duration,
        }
      }
      return {}
    }
  ),
}))
import { getDatabase } from "@/database"
import { rawCheckVideoAccess, rawCheckVideoChannel, rawVideoAccess } from "@/models/index"
import {
  rawCreateVideoChannel,
  rawCreateStudioVideo,
  rawEditStudioVideo,
  rawAttachStudioVideo,
  rawRefreshStudioVideo,
  rawPublishStudioVideo,
  rawDeleteStudioVideo,
  rawSaveVideoCaption,
  rawGetVideoCaption,
  rawListVideoCatalog,
} from "@/models/video"
import {
  rawCreateVideoPlaylist,
  rawSetVideoPlaylist,
  rawGetVideoPlaylist,
  rawCreateVideoSeries,
  rawSaveVideoEpisode,
  rawGetVideoSeries,
} from "@/models/playlist"
import {
  rawStartVideoPlayback,
  rawHeartbeatVideoPlayback,
  rawClearVideoHistory,
  rawRecordVideoQoe,
} from "@/models/video-playback-session"
const ids = [crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID()],
  actors = ids.map((id, i) => ({
    id,
    subject: "gorbox-cloud-" + id,
    isAdmin: false,
    index: i,
  })),
  owner = actors[0]!,
  viewer = actors[1]!,
  editor = actors[2]!
let channelId: string, videoId: string
const db = getDatabase()
// Cloud fixture setup/assertions may execute SQL; production models accept only builders.
async function rawVideoRows<T=Record<string,unknown>>(query:SQL):Promise<T[]> {
  return formatVideoValue(Array.from(await db.execute(query))) as T[]
}
async function current() {
  return (
    await rawVideoRows<{ version: number; visibility: string }>(
      sql`SELECT version,visibility FROM video WHERE id=${videoId}::uuid`
    )
  )[0]!
}
async function publish(visibility: string) {
  return rawPublishStudioVideo(owner, videoId, {
    version: (await current()).version,
    visibility,
  })
}
beforeAll(async () => {
  for (const a of actors)
    await db.execute(
      sql`INSERT INTO "user"(id,external_user_id,email,name) VALUES(${a.id}::uuid,${a.subject},${a.id + "@example.invalid"},'Cloud test fixture')`
    )
  const c = await rawCreateVideoChannel(owner, {
    name: "Cloud fixture",
    handle: "cloud-" + crypto.randomUUID().slice(0, 16),
  })
  channelId = String(c.data.id)
  for (const a of [viewer, editor])
    await db.execute(
      sql`INSERT INTO channel_member(channel_id,user_id,role) VALUES(${channelId}::uuid,${a.id}::uuid,${a === viewer ? "viewer" : "editor"}::channel_role)`
    )
  const v = await rawCreateStudioVideo(owner, {
    channelId,
    title: "Cloud original video",
  })
  videoId = String(v.data.id)
  upstream.resourceId = videoId
  upstream.owner = owner.subject
})
afterAll(async () => {
  for (const id of ids)
    await db.execute(sql`DELETE FROM "user" WHERE id=${id}::uuid`)
  await db.$client.end()
})
it("denies draft detail to an unrelated guest", async () => {
  await expect(rawCheckVideoAccess(videoId, null)).rejects.toMatchObject({
    status: 404,
  })
})
it("allows a channel viewer to preview but forbids edits", async () => {
  expect((await rawCheckVideoAccess(videoId, viewer)).id).toBe(videoId)
  await expect(rawCheckVideoAccess(videoId, viewer, true)).rejects.toMatchObject({
    status: 403,
  })
})
it("permits editors but denies member administration", async () => {
  await expect(rawCheckVideoChannel(editor, channelId)).resolves.toBeTruthy()
  await expect(
    rawCheckVideoChannel(editor, channelId, "admin")
  ).rejects.toMatchObject({ status: 403 })
})
it("revokes access as soon as membership is removed", async () => {
  await db.execute(
    sql`DELETE FROM channel_member WHERE channel_id=${channelId}::uuid AND user_id=${viewer.id}::uuid`
  )
  await expect(rawCheckVideoAccess(videoId, viewer)).rejects.toMatchObject({
    status: 404,
  })
})
it("rejects publishing before verified processing", async () => {
  await expect(publish("public")).rejects.toMatchObject({ status: 409 })
})
it("blocks client status, source URLs, premium flags and duration writes", async () => {
  for (const raw of [
    { status: "ready" },
    { duration: 400 },
    { sourceUrl: "https://foreign.invalid" },
    { isPremium: true },
  ])
    await expect(
      rawEditStudioVideo(owner, videoId, { version: 1, ...raw })
    ).rejects.toBeTruthy()
})
it("increments version and refuses stale writes", async () => {
  const v = await current()
  await rawEditStudioVideo(editor, videoId, {
    version: v.version,
    title: "Edited original",
  })
  await expect(
    rawEditStudioVideo(owner, videoId, {
      version: v.version,
      title: "Lost update",
    })
  ).rejects.toMatchObject({ status: 409 })
})
it("rejects a Media asset bound to a different video", async () => {
  upstream.resourceId = crypto.randomUUID()
  await expect(
    rawAttachStudioVideo(owner, videoId, {
      assetId: crypto.randomUUID(),
      version: (await current()).version,
    })
  ).rejects.toMatchObject({ status: 403 })
  upstream.resourceId = videoId
})
it("attaches an owned private upload and starts processing", async () => {
  const v = await rawAttachStudioVideo(owner, videoId, {
    assetId: crypto.randomUUID(),
    version: (await current()).version,
  })
  expect(v.data).toMatchObject({ visibility: "draft", status: "processing" })
})
it("refuses invalid worker duration instead of trusting metadata", async () => {
  upstream.duration = Infinity
  await expect(rawRefreshStudioVideo(owner, videoId)).rejects.toMatchObject({
    status: 409,
  })
  upstream.duration = 45
})
it("marks ready only from Media worker state and measured duration", async () => {
  const r = await rawRefreshStudioVideo(owner, videoId)
  expect(r.data).toMatchObject({ status: "ready", duration: 45 })
})
it("keeps private playback unavailable to unrelated users", async () => {
  await publish("private")
  await expect(rawCheckVideoAccess(videoId, viewer)).rejects.toMatchObject({
    status: 404,
  })
  expect((await rawCheckVideoAccess(videoId, owner)).id).toBe(videoId)
})
it("allows direct unlisted access while excluding it from public feed", async () => {
  await publish("unlisted")
  expect((await rawCheckVideoAccess(videoId, null)).id).toBe(videoId)
  const feed = await rawListVideoCatalog({
    channel: (
      await rawVideoRows(
        sql`SELECT handle FROM channel WHERE id=${channelId}::uuid`
      )
    )[0]!.handle,
  })
  expect(feed.data).toHaveLength(0)
})
it("publishes a verified video in the public feed", async () => {
  await publish("public")
  const feed = await rawListVideoCatalog({
    channel: (
      await rawVideoRows(
        sql`SELECT handle FROM channel WHERE id=${channelId}::uuid`
      )
    )[0]!.handle,
  })
  expect(feed.data.map((v) => v.video.id)).toContain(videoId)
})
it("round trips WebVTT captions under the same content permissions", async () => {
  await rawSaveVideoCaption(owner, videoId, {
    language: "vi",
    label: "Tiếng Việt",
    vtt: "WEBVTT\n\n00:00:00.000 --> 00:00:01.000\nGorBox\n",
  })
  expect(await rawGetVideoCaption(videoId, "vi", null)).toContain("GorBox")
})
it("rejects active HTML in captions", async () => {
  await expect(
    rawSaveVideoCaption(owner, videoId, {
      language: "vi",
      label: "Test",
      vtt: "WEBVTT\n<script>alert(1)</script>",
    })
  ).rejects.toBeTruthy()
})
it("does not allow a viewer to replace captions", async () => {
  await expect(
    rawSaveVideoCaption(viewer, videoId, {
      language: "vi",
      label: "Test",
      vtt: "WEBVTT\n",
    })
  ).rejects.toMatchObject({ status: 403 })
})
it("saves playlist order atomically, denies foreign edits and hides private playlists", async () => {
  const p = await rawCreateVideoPlaylist(owner, { name: "Cloud playlist" }),
    id = String(p.data.id)
  await rawSetVideoPlaylist(owner, id, { videoIds: [videoId] })
  expect((await rawGetVideoPlaylist(id, owner)).data[0]?.video_id).toBe(videoId)
  await expect(
    rawSetVideoPlaylist(viewer, id, { videoIds: [] })
  ).rejects.toMatchObject({ status: 403 })
  await expect(rawGetVideoPlaylist(id, null)).rejects.toMatchObject({
    status: 404,
  })
  await expect(
    rawSetVideoPlaylist(owner, id, { videoIds: [videoId, videoId] })
  ).rejects.toMatchObject({ status: 400 })
})
it("creates ordered episodes using channel-owned content", async () => {
  const s = await rawCreateVideoSeries(owner, {
      channelId,
      title: "Original test series",
    }),
    id = String(s.data.id)
  await rawSaveVideoEpisode(owner, id, { videoId, season: 1, number: 1 })
  expect((await rawGetVideoSeries(id, null)).data[0]).toMatchObject({
    video_id: videoId,
    number: 1,
    season: 1,
  })
  upstream.removedResourceIds = [id]
  try {
    await expect(rawGetVideoSeries(id, null)).rejects.toMatchObject({
      status: 404,
    })
  } finally {
    upstream.removedResourceIds = []
  }
})
it("denies series creation to a viewer", async () => {
  await expect(
    rawCreateVideoSeries(viewer, { channelId, title: "Forbidden" })
  ).rejects.toMatchObject({ status: 403 })
})
it("hides restricted channel resources from direct interaction access", async () => {
  upstream.removedResourceIds = [channelId]
  try {
    await expect(
      rawVideoAccess(null, {
        resourceId: channelId,
        resourceType: "channel",
        action: "read",
      })
    ).rejects.toMatchObject({ status: 404 })
  } finally {
    upstream.removedResourceIds = []
  }
})
it("binds playback sessions to the current account", async () => {
  const s = await rawStartVideoPlayback(videoId, owner)
  await expect(
    rawHeartbeatVideoPlayback(videoId, s.data.sessionId, viewer, {
      position: 5,
      playing: true,
      sequence: 0,
    })
  ).rejects.toMatchObject({ status: 404 })
})
it("bounds heartbeat credit by server time and ignores duplicate sequence packets", async () => {
  const s = await rawStartVideoPlayback(videoId, owner),
    id = s.data.sessionId
  await db.execute(
    sql`UPDATE video_playback_session SET touched_at=now()-interval '10 seconds' WHERE id=${id}::uuid`
  )
  await rawHeartbeatVideoPlayback(videoId, id, owner, {
    position: 10,
    playing: true,
    sequence: 0,
  })
  const before = (
    await rawVideoRows(
      sql`SELECT credited FROM video_playback_session WHERE id=${id}::uuid`
    )
  )[0]!
  expect(Number(before.credited)).toBeGreaterThanOrEqual(10)
  expect(Number(before.credited)).toBeLessThan(11)
  expect(
    (
      await rawHeartbeatVideoPlayback(videoId, id, owner, {
        position: 40,
        playing: true,
        sequence: 0,
      })
    ).data
  ).toMatchObject({ duplicate: true })
  await rawHeartbeatVideoPlayback(videoId, id, owner, {
    position: 45,
    playing: true,
    sequence: 1,
  })
  const after = (
    await rawVideoRows(
      sql`SELECT credited FROM video_playback_session WHERE id=${id}::uuid`
    )
  )[0]!
  expect(Number(after.credited)).toBeLessThan(11)
})
it("resumes progress on another playback session", async () => {
  const s = await rawStartVideoPlayback(videoId, owner)
  expect(s.data.position).toBeGreaterThanOrEqual(0)
  await rawClearVideoHistory(owner)
  expect((await rawStartVideoPlayback(videoId, owner)).data.position).toBe(0)
})
it("counts one qualified view per account/day even across new sessions", async () => {
  const before = Number(
    (
      await rawVideoRows(
        sql`SELECT view_count FROM video WHERE id=${videoId}::uuid`
      )
    )[0]!.view_count
  )
  for (let i = 0; i < 2; i++) {
    const s = await rawStartVideoPlayback(videoId, owner)
    await db.execute(
      sql`UPDATE video_playback_session SET touched_at=now()-interval '31 seconds' WHERE id=${s.data.sessionId}::uuid`
    )
    await rawHeartbeatVideoPlayback(videoId, s.data.sessionId, owner, {
      position: 30,
      playing: true,
      sequence: 0,
    })
  }
  const after = Number(
    (
      await rawVideoRows(
        sql`SELECT view_count FROM video WHERE id=${videoId}::uuid`
      )
    )[0]!.view_count
  )
  expect(after - before).toBe(1)
})
it("persists exact resume position and isolates history/clear by account", async () => {
  for (const [actor, position] of [
    [owner, 17],
    [viewer, 8],
  ] as const) {
    const s = await rawStartVideoPlayback(videoId, actor)
    await rawHeartbeatVideoPlayback(videoId, s.data.sessionId, actor, {
      position,
      playing: false,
      sequence: 0,
    })
  }
  expect((await rawStartVideoPlayback(videoId, owner)).data.position).toBe(17)
  expect((await rawStartVideoPlayback(videoId, viewer)).data.position).toBe(8)
  await rawClearVideoHistory(owner)
  expect((await rawStartVideoPlayback(videoId, owner)).data.position).toBe(0)
  expect((await rawStartVideoPlayback(videoId, viewer)).data.position).toBe(8)
})
it("accumulates credited watch time across sessions without double-crediting duplicates", async () => {
  await rawClearVideoHistory(owner)
  for (let i = 0; i < 2; i++) {
    const s = await rawStartVideoPlayback(videoId, owner)
    await db.execute(
      sql`UPDATE video_playback_session SET touched_at=now()-interval '5 seconds' WHERE id=${s.data.sessionId}::uuid`
    )
    const packet = { position: 5, playing: true, sequence: 0 }
    await rawHeartbeatVideoPlayback(videoId, s.data.sessionId, owner, packet)
    await rawHeartbeatVideoPlayback(videoId, s.data.sessionId, owner, packet)
  }
  const [h] = await rawVideoRows(
    sql`SELECT watched_seconds FROM watch_history WHERE user_id=${owner.id}::uuid AND video_id=${videoId}::uuid`
  )
  expect(Number(h!.watched_seconds)).toBeGreaterThanOrEqual(10)
  expect(Number(h!.watched_seconds)).toBeLessThan(12)
})
it("stores bounded, idempotent QoE and rejects cross-account telemetry", async () => {
  const s = await rawStartVideoPlayback(videoId, owner)
  await rawRecordVideoQoe(videoId, s.data.sessionId, owner, {
    startupMs: 300,
    rebufferMs: 0,
    errors: 0,
  })
  await rawRecordVideoQoe(videoId, s.data.sessionId, owner, {
    startupMs: 500,
    rebufferMs: 0,
    errors: 1,
  })
  const rows = await rawVideoRows(
    sql`SELECT payload FROM video_delivery_outbox WHERE video_id=${videoId}::uuid AND kind=${"qoe:" + s.data.sessionId}`
  )
  expect(rows).toHaveLength(1)
  expect(rows[0]!.payload).toMatchObject({ startupMs: 300, errors: 0 })
  await expect(
    rawRecordVideoQoe(videoId, s.data.sessionId, viewer, {
      startupMs: 1,
      rebufferMs: 0,
      errors: 0,
    })
  ).rejects.toMatchObject({ status: 404 })
  await expect(
    rawRecordVideoQoe(videoId, s.data.sessionId, owner, {
      startupMs: 1,
      rebufferMs: 2000000,
      errors: 0,
    })
  ).rejects.toMatchObject({ status: 400 })
})
it("keeps episodes in a private parent series out of direct guest access and feed", async () => {
  const [e] = await rawVideoRows(
    sql`SELECT series_id FROM episode WHERE video_id=${videoId}::uuid`
  )
  await db.execute(
    sql`UPDATE series SET visibility='private' WHERE id=${e!.series_id}::uuid`
  )
  await expect(rawCheckVideoAccess(videoId, null)).rejects.toMatchObject({
    status: 404,
  })
  const handle = (
    await rawVideoRows(sql`SELECT handle FROM channel WHERE id=${channelId}::uuid`)
  )[0]!.handle
  expect((await rawListVideoCatalog({ channel: handle })).data).toHaveLength(0)
  await db.execute(
    sql`UPDATE series SET visibility='public' WHERE id=${e!.series_id}::uuid`
  )
})
it("prevents private captions and playback after deletion", async () => {
  await rawDeleteStudioVideo(owner, videoId)
  await expect(rawCheckVideoAccess(videoId, owner)).rejects.toMatchObject({
    status: 404,
  })
  await expect(rawGetVideoCaption(videoId, "vi", owner)).rejects.toMatchObject({
    status: 404,
  })
  await expect(rawStartVideoPlayback(videoId, owner)).rejects.toMatchObject({
    status: 404,
  })
})
