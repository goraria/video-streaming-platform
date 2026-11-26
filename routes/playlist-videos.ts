import { Hono } from "hono"
import {
  actCreatePlaylistVideo,
  actDeletePlaylistVideo,
  actGetPlaylistVideo,
  actListPlaylistVideos,
  actUpdatePlaylistVideo,
} from "@/controllers/playlist-videos"
import { requireAuth } from "@/middlewares/auth"

export const playlistVideosRoutes = new Hono()
playlistVideosRoutes.get("/", requireAuth(), actListPlaylistVideos)
playlistVideosRoutes.post("/", requireAuth(), actCreatePlaylistVideo)
playlistVideosRoutes.get(
  "/:playlistId/:videoId",
  requireAuth(),
  actGetPlaylistVideo
)
playlistVideosRoutes.put(
  "/:playlistId/:videoId",
  requireAuth(),
  actUpdatePlaylistVideo
)
playlistVideosRoutes.patch(
  "/:playlistId/:videoId",
  requireAuth(),
  actUpdatePlaylistVideo
)
playlistVideosRoutes.delete(
  "/:playlistId/:videoId",
  requireAuth(),
  actDeletePlaylistVideo
)
