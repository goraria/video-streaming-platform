import { Router } from "@/lib/http"
import {
  createVideoDailyStatController,
  deleteVideoDailyStatController,
  getVideoDailyStatController,
  listVideoDailyStatsController,
  updateVideoDailyStatController,
} from "@/controllers/video-daily-stats"
import { requireAuth } from "@/middlewares/auth"

export function videoDailyStatsRoutes() {
  const router = Router()
  router.get("/", requireAuth(), listVideoDailyStatsController)
  router.post("/", requireAuth(), createVideoDailyStatController)
  router.get("/:videoId/:date", requireAuth(), getVideoDailyStatController)
  router.put("/:videoId/:date", requireAuth(), updateVideoDailyStatController)
  router.patch("/:videoId/:date", requireAuth(), updateVideoDailyStatController)
  router.delete("/:videoId/:date", requireAuth(), deleteVideoDailyStatController)
  return router
}
