import { Router } from "@/lib/http"
import {
  createSeriesCategoryController,
  deleteSeriesCategoryController,
  getSeriesCategoryController,
  listSeriesCategoriesController,
  updateSeriesCategoryController,
} from "@/controllers/series-categories"
import { requireAuth } from "@/middlewares/auth"

export function seriesCategoriesRoutes() {
  const router = Router()
  router.get("/", requireAuth(), listSeriesCategoriesController)
  router.post("/", requireAuth(), createSeriesCategoryController)
  router.get("/:seriesId/:categoryId", requireAuth(), getSeriesCategoryController)
  router.put("/:seriesId/:categoryId", requireAuth(), updateSeriesCategoryController)
  router.patch("/:seriesId/:categoryId", requireAuth(), updateSeriesCategoryController)
  router.delete("/:seriesId/:categoryId", requireAuth(), deleteSeriesCategoryController)
  return router
}
