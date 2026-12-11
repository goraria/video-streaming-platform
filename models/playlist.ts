import "server-only"
import { and, asc, desc, eq, isNull, sql } from "drizzle-orm"
import { z } from "@gorth-com/structure/cores/zod"
import { getDatabase } from "@/database"
import { rawIsHiddenVideoError, rawVideoRows, rawVideoSelection, rawVideoError, rawCheckVideoAccess, rawCheckVideoChannel, type VideoActor } from "@/models/index"
import { playlistInput } from "@/schemas/gorbox"
import { rawFilterVideoPolicy } from "@/services/gorbox-policy"
import { createCrudRepository, crudKey, type CrudActor, type CrudListOptions, requireOwnedField } from "@/database/crud"
import { playlistsTable, playlistVideosTable, videosTable, seriesTable, seasonsTable, episodesTable, channelsTable, userTable, seriesCategoriesTable, categoriesTable } from "@/database/schema"
import { rawCatalogThumbnail, rawVideoDto, rawTrustedArtwork } from "@/models/video"

export async function rawCreateVideoPlaylist(
  actor: VideoActor,
  raw: unknown
) {
  const p = playlistInput.parse(raw)
  const [v] = await rawVideoRows(
    getDatabase().insert(playlistsTable).values({ownerUserId:actor.id,name:p.name,description:p.description,visibility:p.visibility}).returning(rawVideoSelection(playlistsTable))
  )
  return { data: v }
}
export async function rawListVideoPlaylist(actor: VideoActor) {
  return {
    data: await rawVideoRows(
      getDatabase().select(rawVideoSelection(playlistsTable)).from(playlistsTable).where(and(eq(playlistsTable.ownerUserId,actor.id),isNull(playlistsTable.deletedAt))).orderBy(desc(playlistsTable.updatedAt)).limit(100)
    ),
  }
}
export async function rawGetVideoPlaylist(
  id: string,
  actor: VideoActor | null
) {
  const [p] = await rawVideoRows(
    getDatabase().select(rawVideoSelection(playlistsTable)).from(playlistsTable).where(and(eq(playlistsTable.id,id),isNull(playlistsTable.deletedAt)))
  )
  if (!p || (p.visibility === "private" && p.owner_user_id !== actor?.id))
    rawVideoError(404, "playlist_not_found")
  const candidates = await rawVideoRows<{
    video_id: string
    position: number
    title: string
    thumbnail_url: string | null
  }>(
    getDatabase().select({video_id:playlistVideosTable.videoId,position:playlistVideosTable.position,title:videosTable.title,thumbnail_url:rawCatalogThumbnail(videosTable.id)})
      .from(playlistVideosTable).innerJoin(videosTable,eq(videosTable.id,playlistVideosTable.videoId)).where(eq(playlistVideosTable.playlistId,id)).orderBy(asc(playlistVideosTable.position),asc(videosTable.id))
  )
  const data = []
  for (const v of candidates) {
    try {
      const video = await rawCheckVideoAccess(String(v.video_id), actor)
      const { thumbnail_url, ...entry } = v
      data.push({ ...entry, ...rawVideoDto({ ...video, thumbnail_url }) })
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
      tx.select(rawVideoSelection(playlistsTable)).from(playlistsTable).where(and(eq(playlistsTable.id,id),isNull(playlistsTable.deletedAt))).for("update")
    )
    if (!p || p.owner_user_id !== actor.id)
      rawVideoError(403, "playlist_permission_denied")
    for (const videoId of ids)
      await rawCheckVideoAccess(videoId, actor, false, tx)
    await tx.delete(playlistVideosTable).where(eq(playlistVideosTable.playlistId,id))
    for (const [position, videoId] of ids.entries())
      await tx.insert(playlistVideosTable).values({playlistId:id,videoId,position,addedByUserId:actor.id})
    await tx.update(playlistsTable).set({updatedAt:sql`now()`}).where(eq(playlistsTable.id,id))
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
      tx.insert(seriesTable).values({id,channelId:p.channelId,title:p.title,slug:id,description:p.description,visibility:"public"}).returning(rawVideoSelection(seriesTable))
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
      tx.select(rawVideoSelection(seriesTable)).from(seriesTable).where(and(eq(seriesTable.id,seriesId),isNull(seriesTable.deletedAt))).for("update")
    )
    if (!s) rawVideoError(404, "series_not_found")
    await rawCheckVideoChannel(actor, String(s.channel_id), "edit", tx)
    const v = await rawCheckVideoAccess(p.videoId, actor, true, tx)
    if (v.channel_id !== s.channel_id)
      rawVideoError(403, "episode_channel_mismatch")
    const [season] = await rawVideoRows(
      tx.insert(seasonsTable).values({seriesId,number:p.season,title:"Season "+p.season,visibility:"public"})
        .onConflictDoUpdate({target:[seasonsTable.seriesId,seasonsTable.number],set:{updatedAt:sql`now()`}}).returning({id:seasonsTable.id})
    )
    await tx.insert(episodesTable).values({seriesId,seasonId:String(season.id),videoId:p.videoId,number:p.number})
      .onConflictDoUpdate({target:episodesTable.videoId,set:{seriesId,seasonId:String(season.id),number:p.number}})
    return { saved: true }
  })
}
export async function rawListVideoSeries() {
  return {
    data: await rawFilterVideoPolicy(
      await rawVideoRows<
        Record<string, unknown> & { id: unknown; owner_subject: unknown }
      >(
        getDatabase().select({id:seriesTable.id,title:seriesTable.title,description:seriesTable.description,channel_name:channelsTable.name,owner_subject:userTable.externalUserId})
          .from(seriesTable).innerJoin(channelsTable,eq(channelsTable.id,seriesTable.channelId)).innerJoin(userTable,eq(userTable.id,channelsTable.ownerUserId))
          .where(and(isNull(seriesTable.deletedAt),eq(seriesTable.visibility,"public"),eq(channelsTable.visibility,"public"),eq(userTable.status,"active"),isNull(userTable.deletedAt)))
          .orderBy(desc(seriesTable.updatedAt)).limit(100)
      )
    ),
  }
}
function rawSeriesArtwork(column: "poster_url" | "backdrop_url") {
  const url = column === "poster_url" ? seriesTable.posterUrl : seriesTable.backdropUrl
  return sql`case when ${rawTrustedArtwork(url)} then ${url} end`
}

export async function rawGetVideoSeries(
  id: string,
  actor: VideoActor | null
) {
  const [s] = await rawVideoRows<
    Record<string, unknown> & { id: unknown; owner_subject: unknown }
  >(
    getDatabase().select({id:seriesTable.id,title:seriesTable.title,description:seriesTable.description,status:seriesTable.status,published_at:seriesTable.publishedAt,
      original_title:seriesTable.originalTitle,original_language:seriesTable.originalLanguage,age_rating:seriesTable.ageRating,release_date:seriesTable.releaseDate,is_premium:seriesTable.isPremium,is_featured:seriesTable.isFeatured,
      poster_url:rawSeriesArtwork("poster_url"),backdrop_url:rawSeriesArtwork("backdrop_url"),channel_id:channelsTable.id,channel_name:channelsTable.name,handle:channelsTable.handle,avatar_url:channelsTable.avatarUrl,owner_subject:userTable.externalUserId,
      categories:sql`array(${getDatabase().select({name:categoriesTable.name}).from(seriesCategoriesTable).innerJoin(categoriesTable,eq(categoriesTable.id,seriesCategoriesTable.categoryId)).where(and(eq(seriesCategoriesTable.seriesId,seriesTable.id),eq(categoriesTable.isActive,true))).orderBy(desc(seriesCategoriesTable.isPrimary),asc(categoriesTable.name))})`,
    }).from(seriesTable).innerJoin(channelsTable,eq(channelsTable.id,seriesTable.channelId)).innerJoin(userTable,eq(userTable.id,channelsTable.ownerUserId))
      .where(and(eq(seriesTable.id,id),eq(seriesTable.visibility,"public"),isNull(seriesTable.deletedAt),eq(channelsTable.visibility,"public"),eq(userTable.status,"active"),isNull(userTable.deletedAt)))
  )
  if (!s || !(await rawFilterVideoPolicy([s])).length)
    rawVideoError(404, "series_not_found")
  const episodes = await rawVideoRows<{
    video_id: string
    season_id: string
    season_title: string
    season: number
    number: number
    title: string
    thumbnail_url: string | null
  }>(
    getDatabase().select({video_id:episodesTable.videoId,number:episodesTable.number,season_id:seasonsTable.id,season:seasonsTable.number,season_title:seasonsTable.title,title:videosTable.title,thumbnail_url:rawCatalogThumbnail(videosTable.id)})
      .from(episodesTable).innerJoin(seasonsTable,eq(seasonsTable.id,episodesTable.seasonId)).innerJoin(videosTable,eq(videosTable.id,episodesTable.videoId))
      .where(and(eq(episodesTable.seriesId,id),isNull(seasonsTable.deletedAt),eq(seasonsTable.visibility,"public"))).orderBy(asc(seasonsTable.number),asc(episodesTable.number),asc(episodesTable.id))
  )
  const data = []
  for (const e of episodes) {
    try {
      const video = await rawCheckVideoAccess(String(e.video_id), actor)
      const { thumbnail_url, ...entry } = e
      data.push({ ...entry, ...rawVideoDto({ ...video, thumbnail_url }) })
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

export function rawSearchPublicVideoSeries(query:string,language?:string) {
  return rawVideoRows<Record<string,unknown>&{id:unknown;owner_subject:unknown}>(getDatabase().select({id:seriesTable.id,title:seriesTable.title,description:seriesTable.description,published_at:sql`coalesce(${seriesTable.publishedAt},${seriesTable.createdAt})`,channel_id:channelsTable.id,channel_name:channelsTable.name,handle:channelsTable.handle,avatar_url:channelsTable.avatarUrl,owner_subject:userTable.externalUserId})
    .from(seriesTable).innerJoin(channelsTable,eq(channelsTable.id,seriesTable.channelId)).innerJoin(userTable,eq(userTable.id,channelsTable.ownerUserId))
    .where(and(isNull(seriesTable.deletedAt),eq(seriesTable.visibility,"public"),eq(channelsTable.visibility,"public"),eq(userTable.status,"active"),isNull(userTable.deletedAt),
      sql`strpos(lower(${seriesTable.title}||' '||coalesce(${seriesTable.description},'')),lower(${query}))>0`,language?eq(seriesTable.originalLanguage,language):undefined))
    .orderBy(desc(seriesTable.createdAt),desc(seriesTable.id)).limit(100))
}
