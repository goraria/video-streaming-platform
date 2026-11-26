import { Router } from "@/lib/http"
import {
  createVideoCaptionController,
  deleteVideoCaptionController,
  getVideoCaptionController,
  listVideoCaptionsController,
  updateVideoCaptionController,
} from "@/controllers/video-captions"
import { requireAuth } from "@/middlewares/auth"

export function videoCaptionsRoutes() {
  const router = Router()
  router.get("/", requireAuth(), listVideoCaptionsController)
  router.post("/", requireAuth(), createVideoCaptionController)
  router.get("/:id", requireAuth(), getVideoCaptionController)
  router.put("/:id", requireAuth(), updateVideoCaptionController)
  router.patch("/:id", requireAuth(), updateVideoCaptionController)
  router.delete("/:id", requireAuth(), deleteVideoCaptionController)
  return router
}
