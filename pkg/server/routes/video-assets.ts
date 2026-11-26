import { Router } from "@/lib/http"
import {
  createVideoAssetController,
  deleteVideoAssetController,
  getVideoAssetController,
  listVideoAssetsController,
  updateVideoAssetController,
} from "@/controllers/video-assets"
import { requireAuth } from "@/middlewares/auth"

export function videoAssetsRoutes() {
  const router = Router()
  router.get("/", requireAuth(), listVideoAssetsController)
  router.post("/", requireAuth(), createVideoAssetController)
  router.get("/:id", requireAuth(), getVideoAssetController)
  router.put("/:id", requireAuth(), updateVideoAssetController)
  router.patch("/:id", requireAuth(), updateVideoAssetController)
  router.delete("/:id", requireAuth(), deleteVideoAssetController)
  return router
}
