import { and, eq } from "drizzle-orm"
import { getDatabase } from "@/database"
import {
  channelMembersTable,
  channelsTable,
  playlistsTable,
  seriesTable,
  videosTable,
} from "@/database/schema"
import { CrudError, type CrudActor } from "@/database/crud"

export async function requireChannelManager(
  channelId: string | null,
  actor: CrudActor
) {
  if (actor.isAdmin) return
  if (!channelId)
    throw new CrudError(400, "missing_channel", "channelId is required")

  const [channel] = await getDatabase()
    .select({ ownerUserId: channelsTable.ownerUserId })
    .from(channelsTable)
    .where(eq(channelsTable.id, channelId))
    .limit(1)
  if (channel?.ownerUserId === actor.userId) return

  const [membership] = await getDatabase()
    .select({ role: channelMembersTable.role })
    .from(channelMembersTable)
    .where(
      and(
        eq(channelMembersTable.channelId, channelId),
        eq(channelMembersTable.userId, actor.userId)
      )
    )
    .limit(1)
  if (!membership || !["owner", "admin", "editor"].includes(membership.role)) {
    throw new CrudError(
      403,
      "channel_manager_required",
      "Channel manager access required"
    )
  }
}

export async function requireChannelViewer(
  channelId: string | null,
  actor: CrudActor
) {
  if (actor.isAdmin) return
  if (!channelId) {
    throw new CrudError(400, "missing_channel", "channelId is required")
  }
  const [channel] = await getDatabase()
    .select({ visibility: channelsTable.visibility })
    .from(channelsTable)
    .where(eq(channelsTable.id, channelId))
    .limit(1)
  if (!channel) {
    throw new CrudError(404, "channel_not_found", "Channel not found")
  }
  if (channel.visibility === "public") return
  await requireChannelManager(channelId, actor)
}

export async function requireVideoManager(
  videoId: string | null,
  actor: CrudActor
) {
  if (actor.isAdmin) return
  if (!videoId) throw new CrudError(400, "missing_video", "videoId is required")
  const [video] = await getDatabase()
    .select({ channelId: videosTable.channelId })
    .from(videosTable)
    .where(eq(videosTable.id, videoId))
    .limit(1)
  if (!video) throw new CrudError(404, "video_not_found", "Video not found")
  await requireChannelManager(video.channelId, actor)
}

export async function requireVideoViewer(
  videoId: string | null,
  actor: CrudActor
) {
  if (actor.isAdmin) return
  if (!videoId) {
    throw new CrudError(400, "missing_video", "videoId is required")
  }
  const [video] = await getDatabase()
    .select({ visibility: videosTable.visibility, status: videosTable.status })
    .from(videosTable)
    .where(eq(videosTable.id, videoId))
    .limit(1)
  if (!video) throw new CrudError(404, "video_not_found", "Video not found")
  if (video.visibility === "public" && video.status === "ready") return
  await requireVideoManager(videoId, actor)
}

export async function requireSeriesManager(
  seriesId: string | null,
  actor: CrudActor
) {
  if (actor.isAdmin) return
  if (!seriesId) {
    throw new CrudError(400, "missing_series", "seriesId is required")
  }
  const [series] = await getDatabase()
    .select({ channelId: seriesTable.channelId })
    .from(seriesTable)
    .where(eq(seriesTable.id, seriesId))
    .limit(1)
  if (!series) throw new CrudError(404, "series_not_found", "Series not found")
  await requireChannelManager(series.channelId, actor)
}

export async function requireSeriesViewer(
  seriesId: string | null,
  actor: CrudActor
) {
  if (actor.isAdmin) return
  if (!seriesId) {
    throw new CrudError(400, "missing_series", "seriesId is required")
  }
  const [series] = await getDatabase()
    .select({ visibility: seriesTable.visibility })
    .from(seriesTable)
    .where(eq(seriesTable.id, seriesId))
    .limit(1)
  if (!series) throw new CrudError(404, "series_not_found", "Series not found")
  if (series.visibility === "public") return
  await requireSeriesManager(seriesId, actor)
}

export async function requirePlaylistOwner(
  playlistId: string | null,
  actor: CrudActor
) {
  if (actor.isAdmin) return
  if (!playlistId) {
    throw new CrudError(400, "missing_playlist", "playlistId is required")
  }
  const [playlist] = await getDatabase()
    .select({ ownerUserId: playlistsTable.ownerUserId })
    .from(playlistsTable)
    .where(eq(playlistsTable.id, playlistId))
    .limit(1)
  if (!playlist)
    throw new CrudError(404, "playlist_not_found", "Playlist not found")
  if (playlist.ownerUserId !== actor.userId) {
    throw new CrudError(403, "forbidden", "Playlist belongs to another user")
  }
}
