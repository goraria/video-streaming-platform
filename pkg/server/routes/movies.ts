import { Router } from "@/lib/http"
import {
  createMovieController,
  deleteMovieController,
  getMovieController,
  listMoviesController,
  updateMovieController,
} from "@/controllers/movies"
import { requireAuth } from "@/middlewares/auth"

export function moviesRoutes() {
  const router = Router()
  router.get("/", requireAuth(), listMoviesController)
  router.post("/", requireAuth(), createMovieController)
  router.get("/:id", requireAuth(), getMovieController)
  router.put("/:id", requireAuth(), updateMovieController)
  router.patch("/:id", requireAuth(), updateMovieController)
  router.delete("/:id", requireAuth(), deleteMovieController)
  return router
}
