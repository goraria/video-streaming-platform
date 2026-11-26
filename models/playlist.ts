import "server-only"
import { sql } from "drizzle-orm"
import { z } from "@gorth-com/structure/cores/zod"
import { getDatabase } from "@/database"
import { rawIsHiddenVideoError, rawVideoRows, rawVideoError, rawCheckVideoAccess, rawCheckVideoChannel, type VideoActor } from "@/models/index"
import { playlistInput } from "@/schemas/gorbox"
import { rawFilterVideoPolicy } from "@/services/gorbox-policy"
import { createCrudRepository, crudKey, type CrudActor, type CrudListOptions, requireOwnedField } from "@/database/crud"
import { playlistsTable } from "@/database/schema"

export async function rawCreateVideoPlaylist(
  actor: VideoActor,
  raw: unknown
) {
  const p = playlistInput.parse(raw)
  const [v] = await rawVideoRows(
    sql`INSERT INTO playlist(owner_user_id,name,description,visibility) VALUES (${actor.id}::uuid,${p.name},${p.description},${p.visibility}) RETURNING *`
  )
  return { data: v }
}
export async function rawListVideoPlaylist(actor: VideoActor) {
  return {
    data: await rawVideoRows(
      sql`SELECT * FROM playlist WHERE owner_user_id=${actor.id}::uuid AND deleted_at IS NULL ORDER BY updated_at DESC LIMIT 100`
    ),
  }
}
export async function rawGetVideoPlaylist(
  id: string,
  actor: VideoActor | null
) {
  const [p] = await rawVideoRows(
    sql`SELECT * FROM playlist WHERE id=${id}::uuid AND deleted_at IS NULL`
  )
  if (!p || (p.visibility === "private" && p.owner_user_id !== actor?.id))
    rawVideoError(404, "playlist_not_found")
  const candidates = await rawVideoRows(
    sql`SELECT pv.video_id,pv.position,v.title FROM playlist_video pv JOIN video v ON v.id=pv.video_id WHERE pv.playlist_id=${id}::uuid ORDER BY pv.position,v.id`
  )
  const data = []
  for (const v of candidates) {
    try {
      await rawCheckVideoAccess(String(v.video_id), actor)
      data.push(v)
    } catch (error) {
      if (!rawIsHiddenVideoError(error)) throw error
    }
  }
  return { data, playlist: p }
}
export async function rawSetVideoPlaylist(
  actor: VideoActor,
  id: string,
  raw: unknown
) {
  const ids = z
    .object({ videoIds: z.array(z.uuid()).max(500) })
    .strict()
    .parse(raw).videoIds
  if (new Set(ids).size !== ids.length)
    rawVideoError(400, "duplicate_video")
  return getDatabase().transaction(async (tx) => {
    const [p] = await rawVideoRows(
      sql`SELECT * FROM playlist WHERE id=${id}::uuid AND deleted_at IS NULL FOR UPDATE`,
      tx
    )
    if (!p || p.owner_user_id !== actor.id)
      rawVideoError(403, "playlist_permission_denied")
    for (const videoId of ids)
      await rawCheckVideoAccess(videoId, actor, false, tx)
    await tx.execute(
      sql`DELETE FROM playlist_video WHERE playlist_id=${id}::uuid`
    )
    for (const [position, videoId] of ids.entries())
      await tx.execute(
        sql`INSERT INTO playlist_video(playlist_id,video_id,position,added_by_user_id) VALUES (${id}::uuid,${videoId}::uuid,${position},${actor.id}::uuid)`
      )
    await tx.execute(
      sql`UPDATE playlist SET updated_at=now() WHERE id=${id}::uuid`
    )
    return { saved: true }
  })
}
export async function rawCreateVideoSeries(
  actor: VideoActor,
  raw: unknown
) {
  const p = z
    .object({
      channelId: z.uuid(),
      title: z.string().trim().min(1).max(300),
      description: z.string().max(10000).default(""),
    })
    .strict()
    .parse(raw)
  return getDatabase().transaction(async (tx) => {
    await rawCheckVideoChannel(actor, p.channelId, "edit", tx)
    const id = crypto.randomUUID()
    const [s] = await rawVideoRows(
      sql`INSERT INTO series(id,channel_id,title,slug,description,visibility) VALUES (${id}::uuid,${p.channelId}::uuid,${p.title},${id},${p.description},'public') RETURNING *`,
      tx
    )
    return { data: s }
  })
}
export async function rawSaveVideoEpisode(
  actor: VideoActor,
  seriesId: string,
  raw: unknown
) {
  const p = z
    .object({
      videoId: z.uuid(),
      season: z.number().int().min(1).max(1000),
      number: z.number().int().min(1).max(10000),
    })
    .strict()
    .parse(raw)
  return getDatabase().transaction(async (tx) => {
    const [s] = await rawVideoRows(
      sql`SELECT * FROM series WHERE id=${seriesId}::uuid AND deleted_at IS NULL FOR UPDATE`,
      tx
    )
    if (!s) rawVideoError(404, "series_not_found")
    await rawCheckVideoChannel(actor, String(s.channel_id), "edit", tx)
    const v = await rawCheckVideoAccess(p.videoId, actor, true, tx)
    if (v.channel_id !== s.channel_id)
      rawVideoError(403, "episode_channel_mismatch")
    const [season] = await rawVideoRows(
      sql`INSERT INTO season(series_id,number,title,visibility) VALUES (${seriesId}::uuid,${p.season},${"Season " + p.season},'public') ON CONFLICT(series_id,number) DO UPDATE SET updated_at=now() RETURNING id`,
      tx
    )
    await tx.execute(
      sql`INSERT INTO episode(series_id,season_id,video_id,number) VALUES (${seriesId}::uuid,${season.id}::uuid,${p.videoId}::uuid,${p.number}) ON CONFLICT(video_id) DO UPDATE SET series_id=EXCLUDED.series_id,season_id=EXCLUDED.season_id,number=EXCLUDED.number`
    )
    return { saved: true }
  })
}
export async function rawListVideoSeries() {
  return {
    data: await rawFilterVideoPolicy(
      await rawVideoRows<
        Record<string, unknown> & { id: unknown; owner_subject: unknown }
      >(
        sql`SELECT s.id,s.title,s.description,c.name AS channel_name,u.external_user_id AS owner_subject FROM series s JOIN channel c ON c.id=s.channel_id JOIN "user" u ON u.id=c.owner_user_id WHERE s.deleted_at IS NULL AND s.visibility='public' AND c.visibility='public' AND u.status='active' AND u.deleted_at IS NULL ORDER BY s.updated_at DESC LIMIT 100`
      )
    ),
  }
}
export async function rawGetVideoSeries(
  id: string,
  actor: VideoActor | null
) {
  const [s] = await rawVideoRows<
    Record<string, unknown> & { id: unknown; owner_subject: unknown }
  >(
    sql`SELECT s.id,s.title,s.description,s.status,s.published_at,u.external_user_id AS owner_subject FROM series s JOIN channel c ON c.id=s.channel_id JOIN "user" u ON u.id=c.owner_user_id WHERE s.id=${id}::uuid AND s.visibility='public' AND s.deleted_at IS NULL AND c.visibility='public' AND u.status='active' AND u.deleted_at IS NULL`
  )
  if (!s || !(await rawFilterVideoPolicy([s])).length)
    rawVideoError(404, "series_not_found")
  const episodes = await rawVideoRows(
    sql`SELECT e.video_id,e.number,se.number AS season,v.title FROM episode e JOIN season se ON se.id=e.season_id JOIN video v ON v.id=e.video_id WHERE e.series_id=${id}::uuid AND se.deleted_at IS NULL AND se.visibility='public' ORDER BY se.number,e.number,e.id`
  )
  const data = []
  for (const e of episodes) {
    try {
      await rawCheckVideoAccess(String(e.video_id), actor)
      data.push(e)
    } catch (error) {
      if (!rawIsHiddenVideoError(error)) throw error
    }
  }
  const series: Record<string, unknown> = { ...s }
  delete series.owner_subject
  return { series, data }
}

const repository = createCrudRepository(
  "playlist",
  {
    table: playlistsTable,
    keys: [crudKey("id", playlistsTable.id)],
    createFields: [
      "ownerUserId",
      "channelId",
      "name",
      "description",
      "visibility",
      "thumbnailUrl",
    ],
    updateFields: [
      "channelId",
      "name",
      "description",
      "visibility",
      "thumbnailUrl",
      "deletedAt",
    ],
    dateFields: ["deletedAt"],
    orderBy: playlistsTable.createdAt,
    touchUpdatedAt: true,
  },
  {
    read: (row, actor) => {
      if (row.visibility === "public") return
      requireOwnedField(row, "ownerUserId", actor)
    },
    create: (payload, actor) =>
      requireOwnedField(payload, "ownerUserId", actor),
    mutate: (row, actor) => requireOwnedField(row, "ownerUserId", actor),
  }
)

export async function rawListPlaylists(
  actor: CrudActor,
  options?: CrudListOptions
) {
  try {
    return await repository.list(actor, options)
  } catch (error) {
    throw error
  }
}

export async function rawGetPlaylist(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.get(actor, params)
  } catch (error) {
    throw error
  }
}

export async function rawCreatePlaylist(actor: CrudActor, input: unknown) {
  try {
    return await repository.create(actor, input)
  } catch (error) {
    throw error
  }
}

export async function rawUpdatePlaylist(
  actor: CrudActor,
  params: Record<string, string | undefined>,
  input: unknown
) {
  try {
    return await repository.update(actor, params, input)
  } catch (error) {
    throw error
  }
}

export async function rawDeletePlaylist(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.remove(actor, params)
  } catch (error) {
    throw error
  }
}
