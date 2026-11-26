import { Hono } from "hono"
import {
  actCreateCategory,
  actDeleteCategory,
  actGetCategory,
  actListCategories,
  actUpdateCategory,
} from "@/controllers/categories"
import { requireAuth } from "@/middlewares/auth"

export const categoriesRoutes = new Hono()
categoriesRoutes.get("/", requireAuth(), actListCategories)
categoriesRoutes.post("/", requireAuth(), actCreateCategory)
categoriesRoutes.get("/:id", requireAuth(), actGetCategory)
categoriesRoutes.put("/:id", requireAuth(), actUpdateCategory)
categoriesRoutes.patch("/:id", requireAuth(), actUpdateCategory)
categoriesRoutes.delete("/:id", requireAuth(), actDeleteCategory)
