import { Router } from "@/lib/http"
import {
  createVideoViewEventController,
  deleteVideoViewEventController,
  getVideoViewEventController,
  listVideoViewEventsController,
  updateVideoViewEventController,
} from "@/controllers/video-view-events"
import { requireAuth } from "@/middlewares/auth"

export function videoViewEventsRoutes() {
  const router = Router()
  router.get("/", requireAuth(), listVideoViewEventsController)
  router.post("/", requireAuth(), createVideoViewEventController)
  router.get("/:id", requireAuth(), getVideoViewEventController)
  router.put("/:id", requireAuth(), updateVideoViewEventController)
  router.patch("/:id", requireAuth(), updateVideoViewEventController)
  router.delete("/:id", requireAuth(), deleteVideoViewEventController)
  return router
}
