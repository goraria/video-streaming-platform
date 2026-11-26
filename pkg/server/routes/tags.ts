import { Router } from "@/lib/http"
import {
  createTagController,
  deleteTagController,
  getTagController,
  listTagsController,
  updateTagController,
} from "@/controllers/tags"
import { requireAuth } from "@/middlewares/auth"

export function tagsRoutes() {
  const router = Router()
  router.get("/", requireAuth(), listTagsController)
  router.post("/", requireAuth(), createTagController)
  router.get("/:id", requireAuth(), getTagController)
  router.put("/:id", requireAuth(), updateTagController)
  router.patch("/:id", requireAuth(), updateTagController)
  router.delete("/:id", requireAuth(), deleteTagController)
  return router
}
