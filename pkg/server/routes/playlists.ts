import { Router } from "@/lib/http"
import {
  createPlaylistController,
  deletePlaylistController,
  getPlaylistController,
  listPlaylistsController,
  updatePlaylistController,
} from "@/controllers/playlists"
import { requireAuth } from "@/middlewares/auth"

export function playlistsRoutes() {
  const router = Router()
  router.get("/", requireAuth(), listPlaylistsController)
  router.post("/", requireAuth(), createPlaylistController)
  router.get("/:id", requireAuth(), getPlaylistController)
  router.put("/:id", requireAuth(), updatePlaylistController)
  router.patch("/:id", requireAuth(), updatePlaylistController)
  router.delete("/:id", requireAuth(), deletePlaylistController)
  return router
}
