import { Router } from "@/lib/http"
import {
  createVideoTagController,
  deleteVideoTagController,
  getVideoTagController,
  listVideoTagsController,
  updateVideoTagController,
} from "@/controllers/video-tags"
import { requireAuth } from "@/middlewares/auth"

export function videoTagsRoutes() {
  const router = Router()
  router.get("/", requireAuth(), listVideoTagsController)
  router.post("/", requireAuth(), createVideoTagController)
  router.get("/:videoId/:tagId", requireAuth(), getVideoTagController)
  router.put("/:videoId/:tagId", requireAuth(), updateVideoTagController)
  router.patch("/:videoId/:tagId", requireAuth(), updateVideoTagController)
  router.delete("/:videoId/:tagId", requireAuth(), deleteVideoTagController)
  return router
}
