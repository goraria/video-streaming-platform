import { Hono } from "hono"
import {
  actCreateVideoCategory,
  actDeleteVideoCategory,
  actGetVideoCategory,
  actListVideoCategories,
  actUpdateVideoCategory,
} from "@/controllers/video-categories"
import { requireAuth } from "@/middlewares/auth"

export const videoCategoriesRoutes = new Hono()
videoCategoriesRoutes.get("/", requireAuth(), actListVideoCategories)
videoCategoriesRoutes.post("/", requireAuth(), actCreateVideoCategory)
videoCategoriesRoutes.get(
  "/:videoId/:categoryId",
  requireAuth(),
  actGetVideoCategory
)
videoCategoriesRoutes.put(
  "/:videoId/:categoryId",
  requireAuth(),
  actUpdateVideoCategory
)
videoCategoriesRoutes.patch(
  "/:videoId/:categoryId",
  requireAuth(),
  actUpdateVideoCategory
)
videoCategoriesRoutes.delete(
  "/:videoId/:categoryId",
  requireAuth(),
  actDeleteVideoCategory
)
