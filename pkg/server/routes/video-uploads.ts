import { Router } from "@/lib/http"
import {
  createVideoUploadController,
  deleteVideoUploadController,
  getVideoUploadController,
  listVideoUploadsController,
  updateVideoUploadController,
} from "@/controllers/video-uploads"
import { requireAuth } from "@/middlewares/auth"

export function videoUploadsRoutes() {
  const router = Router()
  router.get("/", requireAuth(), listVideoUploadsController)
  router.post("/", requireAuth(), createVideoUploadController)
  router.get("/:id", requireAuth(), getVideoUploadController)
  router.put("/:id", requireAuth(), updateVideoUploadController)
  router.patch("/:id", requireAuth(), updateVideoUploadController)
  router.delete("/:id", requireAuth(), deleteVideoUploadController)
  return router
}
