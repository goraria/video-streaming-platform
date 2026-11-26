import { Hono } from "hono"
import {
  actCreatePlaylist,
  actDeletePlaylist,
  actGetPlaylist,
  actListPlaylists,
  actUpdatePlaylist,
} from "@/controllers/playlists"
import { requireAuth } from "@/middlewares/auth"

export const playlistsRoutes = new Hono()
playlistsRoutes.get("/", requireAuth(), actListPlaylists)
playlistsRoutes.post("/", requireAuth(), actCreatePlaylist)
playlistsRoutes.get("/:id", requireAuth(), actGetPlaylist)
playlistsRoutes.put("/:id", requireAuth(), actUpdatePlaylist)
playlistsRoutes.patch("/:id", requireAuth(), actUpdatePlaylist)
playlistsRoutes.delete("/:id", requireAuth(), actDeletePlaylist)
