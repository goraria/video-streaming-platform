import { Router } from "@/lib/http"
import {
  createVideoReportController,
  deleteVideoReportController,
  getVideoReportController,
  listVideoReportsController,
  updateVideoReportController,
} from "@/controllers/video-reports"
import { requireAuth } from "@/middlewares/auth"

export function videoReportsRoutes() {
  const router = Router()
  router.get("/", requireAuth(), listVideoReportsController)
  router.post("/", requireAuth(), createVideoReportController)
  router.get("/:id", requireAuth(), getVideoReportController)
  router.put("/:id", requireAuth(), updateVideoReportController)
  router.patch("/:id", requireAuth(), updateVideoReportController)
  router.delete("/:id", requireAuth(), deleteVideoReportController)
  return router
}
