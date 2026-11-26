import { Router } from "@/lib/http"
import {
  createVideoImageController,
  deleteVideoImageController,
  getVideoImageController,
  listVideoImagesController,
  updateVideoImageController,
} from "@/controllers/video-images"
import { requireAuth } from "@/middlewares/auth"

export function videoImagesRoutes() {
  const router = Router()
  router.get("/", requireAuth(), listVideoImagesController)
  router.post("/", requireAuth(), createVideoImageController)
  router.get("/:id", requireAuth(), getVideoImageController)
  router.put("/:id", requireAuth(), updateVideoImageController)
  router.patch("/:id", requireAuth(), updateVideoImageController)
  router.delete("/:id", requireAuth(), deleteVideoImageController)
  return router
}
