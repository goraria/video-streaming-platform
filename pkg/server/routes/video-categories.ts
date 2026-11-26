import { Router } from "@/lib/http"
import {
  createVideoCategoryController,
  deleteVideoCategoryController,
  getVideoCategoryController,
  listVideoCategoriesController,
  updateVideoCategoryController,
} from "@/controllers/video-categories"
import { requireAuth } from "@/middlewares/auth"

export function videoCategoriesRoutes() {
  const router = Router()
  router.get("/", requireAuth(), listVideoCategoriesController)
  router.post("/", requireAuth(), createVideoCategoryController)
  router.get("/:videoId/:categoryId", requireAuth(), getVideoCategoryController)
  router.put("/:videoId/:categoryId", requireAuth(), updateVideoCategoryController)
  router.patch("/:videoId/:categoryId", requireAuth(), updateVideoCategoryController)
  router.delete("/:videoId/:categoryId", requireAuth(), deleteVideoCategoryController)
  return router
}
