import { Router } from "@/lib/http"
import {
  createVideoController,
  deleteVideoController,
  getVideoController,
  getPublicVideoController,
  listVideoFeedController,
  listVideosController,
  updateVideoController,
} from "@/controllers/videos"
import { recordVideoView } from "@/controllers/video-playback"
import { requireAuth } from "@/middlewares/auth"

export function videosRoutes() {
  const router = Router()
  router.get("/feed", listVideoFeedController)
  router.get("/view/:id", getPublicVideoController)
  router.post("/view/:id", recordVideoView)
  router.get("/", requireAuth(), listVideosController)
  router.post("/", requireAuth(), createVideoController)
  router.get("/:id", requireAuth(), getVideoController)
  router.put("/:id", requireAuth(), updateVideoController)
  router.patch("/:id", requireAuth(), updateVideoController)
  router.delete("/:id", requireAuth(), deleteVideoController)
  return router
}
