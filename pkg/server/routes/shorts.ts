import { Router } from "@/lib/http"
import {
  createShortController,
  deleteShortController,
  getShortController,
  listShortsController,
  updateShortController,
} from "@/controllers/shorts"
import { requireAuth } from "@/middlewares/auth"

export function shortsRoutes() {
  const router = Router()
  router.get("/", requireAuth(), listShortsController)
  router.post("/", requireAuth(), createShortController)
  router.get("/:id", requireAuth(), getShortController)
  router.put("/:id", requireAuth(), updateShortController)
  router.patch("/:id", requireAuth(), updateShortController)
  router.delete("/:id", requireAuth(), deleteShortController)
  return router
}
