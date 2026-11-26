import { Hono } from "hono"
import {
  actCreateMovie,
  actDeleteMovie,
  actGetMovie,
  actListMovies,
  actUpdateMovie,
} from "@/controllers/movies"
import { requireAuth } from "@/middlewares/auth"

export const moviesRoutes = new Hono()
moviesRoutes.get("/", requireAuth(), actListMovies)
moviesRoutes.post("/", requireAuth(), actCreateMovie)
moviesRoutes.get("/:id", requireAuth(), actGetMovie)
moviesRoutes.put("/:id", requireAuth(), actUpdateMovie)
moviesRoutes.patch("/:id", requireAuth(), actUpdateMovie)
moviesRoutes.delete("/:id", requireAuth(), actDeleteMovie)
