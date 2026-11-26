import { Hono } from "hono"
import {
  actCreateSeries,
  actDeleteSeries,
  actGetSeries,
  actListSeries,
  actUpdateSeries,
} from "@/controllers/series"
import { requireAuth } from "@/middlewares/auth"

export const seriesRoutes = new Hono()
seriesRoutes.get("/", requireAuth(), actListSeries)
seriesRoutes.post("/", requireAuth(), actCreateSeries)
seriesRoutes.get("/:id", requireAuth(), actGetSeries)
seriesRoutes.put("/:id", requireAuth(), actUpdateSeries)
seriesRoutes.patch("/:id", requireAuth(), actUpdateSeries)
seriesRoutes.delete("/:id", requireAuth(), actDeleteSeries)
