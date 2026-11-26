import { Router } from "@/lib/http"
import {
  createSeriesController,
  deleteSeriesController,
  getSeriesController,
  listSeriesController,
  updateSeriesController,
} from "@/controllers/series"
import { requireAuth } from "@/middlewares/auth"

export function seriesRoutes() {
  const router = Router()
  router.get("/", requireAuth(), listSeriesController)
  router.post("/", requireAuth(), createSeriesController)
  router.get("/:id", requireAuth(), getSeriesController)
  router.put("/:id", requireAuth(), updateSeriesController)
  router.patch("/:id", requireAuth(), updateSeriesController)
  router.delete("/:id", requireAuth(), deleteSeriesController)
  return router
}
