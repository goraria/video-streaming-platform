import { Router } from "@/lib/http"
import {
  createPlaylistVideoController,
  deletePlaylistVideoController,
  getPlaylistVideoController,
  listPlaylistVideosController,
  updatePlaylistVideoController,
} from "@/controllers/playlist-videos"
import { requireAuth } from "@/middlewares/auth"

export function playlistVideosRoutes() {
  const router = Router()
  router.get("/", requireAuth(), listPlaylistVideosController)
  router.post("/", requireAuth(), createPlaylistVideoController)
  router.get("/:playlistId/:videoId", requireAuth(), getPlaylistVideoController)
  router.put("/:playlistId/:videoId", requireAuth(), updatePlaylistVideoController)
  router.patch("/:playlistId/:videoId", requireAuth(), updatePlaylistVideoController)
  router.delete("/:playlistId/:videoId", requireAuth(), deletePlaylistVideoController)
  return router
}
