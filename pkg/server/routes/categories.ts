import { Router } from "@/lib/http"
import {
  createCategoryController,
  deleteCategoryController,
  getCategoryController,
  listCategoriesController,
  updateCategoryController,
} from "@/controllers/categories"
import { requireAuth } from "@/middlewares/auth"

export function categoriesRoutes() {
  const router = Router()
  router.get("/", requireAuth(), listCategoriesController)
  router.post("/", requireAuth(), createCategoryController)
  router.get("/:id", requireAuth(), getCategoryController)
  router.put("/:id", requireAuth(), updateCategoryController)
  router.patch("/:id", requireAuth(), updateCategoryController)
  router.delete("/:id", requireAuth(), deleteCategoryController)
  return router
}
