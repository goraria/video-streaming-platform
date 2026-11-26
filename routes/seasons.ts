import { Hono } from "hono"
import {
  actCreateSeason,
  actDeleteSeason,
  actGetSeason,
  actListSeasons,
  actUpdateSeason,
} from "@/controllers/seasons"
import { requireAuth } from "@/middlewares/auth"

export const seasonsRoutes = new Hono()
seasonsRoutes.get("/", requireAuth(), actListSeasons)
seasonsRoutes.post("/", requireAuth(), actCreateSeason)
seasonsRoutes.get("/:id", requireAuth(), actGetSeason)
seasonsRoutes.put("/:id", requireAuth(), actUpdateSeason)
seasonsRoutes.patch("/:id", requireAuth(), actUpdateSeason)
seasonsRoutes.delete("/:id", requireAuth(), actDeleteSeason)
