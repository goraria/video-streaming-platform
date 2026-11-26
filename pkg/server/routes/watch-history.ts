import { Router } from "@/lib/http"
import {
  createWatchHistoryController,
  deleteWatchHistoryController,
  getWatchHistoryController,
  listWatchHistoryController,
  updateWatchHistoryController,
} from "@/controllers/watch-history"
import { recordWatchProgress } from "@/controllers/video-playback"
import { requireAuth } from "@/middlewares/auth"

export function watchHistoryRoutes() {
  const router = Router()
  router.get("/", requireAuth(), listWatchHistoryController)
  router.post("/progress/:id", requireAuth(), recordWatchProgress)
  router.post("/", requireAuth(), createWatchHistoryController)
  router.get("/:userId/:videoId", requireAuth(), getWatchHistoryController)
  router.put("/:userId/:videoId", requireAuth(), updateWatchHistoryController)
  router.patch("/:userId/:videoId", requireAuth(), updateWatchHistoryController)
  router.delete("/:userId/:videoId", requireAuth(), deleteWatchHistoryController)
  return router
}
