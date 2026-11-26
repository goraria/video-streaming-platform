import { Router } from "@/lib/http"
import {
  createVideoChapterController,
  deleteVideoChapterController,
  getVideoChapterController,
  listVideoChaptersController,
  updateVideoChapterController,
} from "@/controllers/video-chapters"
import { requireAuth } from "@/middlewares/auth"

export function videoChaptersRoutes() {
  const router = Router()
  router.get("/", requireAuth(), listVideoChaptersController)
  router.post("/", requireAuth(), createVideoChapterController)
  router.get("/:id", requireAuth(), getVideoChapterController)
  router.put("/:id", requireAuth(), updateVideoChapterController)
  router.patch("/:id", requireAuth(), updateVideoChapterController)
  router.delete("/:id", requireAuth(), deleteVideoChapterController)
  return router
}
