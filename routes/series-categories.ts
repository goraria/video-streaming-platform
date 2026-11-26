import { Hono } from "hono"
import {
  actCreateSeriesCategory,
  actDeleteSeriesCategory,
  actGetSeriesCategory,
  actListSeriesCategories,
  actUpdateSeriesCategory,
} from "@/controllers/series-categories"
import { requireAuth } from "@/middlewares/auth"

export const seriesCategoriesRoutes = new Hono()
seriesCategoriesRoutes.get("/", requireAuth(), actListSeriesCategories)
seriesCategoriesRoutes.post("/", requireAuth(), actCreateSeriesCategory)
seriesCategoriesRoutes.get(
  "/:seriesId/:categoryId",
  requireAuth(),
  actGetSeriesCategory
)
seriesCategoriesRoutes.put(
  "/:seriesId/:categoryId",
  requireAuth(),
  actUpdateSeriesCategory
)
seriesCategoriesRoutes.patch(
  "/:seriesId/:categoryId",
  requireAuth(),
  actUpdateSeriesCategory
)
seriesCategoriesRoutes.delete(
  "/:seriesId/:categoryId",
  requireAuth(),
  actDeleteSeriesCategory
)
