import { Hono } from "hono"
import {
  actCreateEpisode,
  actDeleteEpisode,
  actGetEpisode,
  actListEpisodes,
  actUpdateEpisode,
} from "@/controllers/episodes"
import { requireAuth } from "@/middlewares/auth"

export const episodesRoutes = new Hono()
episodesRoutes.get("/", requireAuth(), actListEpisodes)
episodesRoutes.post("/", requireAuth(), actCreateEpisode)
episodesRoutes.get("/:id", requireAuth(), actGetEpisode)
episodesRoutes.put("/:id", requireAuth(), actUpdateEpisode)
episodesRoutes.patch("/:id", requireAuth(), actUpdateEpisode)
episodesRoutes.delete("/:id", requireAuth(), actDeleteEpisode)
