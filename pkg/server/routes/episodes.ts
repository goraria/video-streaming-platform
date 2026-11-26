import { Router } from "@/lib/http"
import {
  createEpisodeController,
  deleteEpisodeController,
  getEpisodeController,
  listEpisodesController,
  updateEpisodeController,
} from "@/controllers/episodes"
import { requireAuth } from "@/middlewares/auth"

export function episodesRoutes() {
  const router = Router()
  router.get("/", requireAuth(), listEpisodesController)
  router.post("/", requireAuth(), createEpisodeController)
  router.get("/:id", requireAuth(), getEpisodeController)
  router.put("/:id", requireAuth(), updateEpisodeController)
  router.patch("/:id", requireAuth(), updateEpisodeController)
  router.delete("/:id", requireAuth(), deleteEpisodeController)
  return router
}
