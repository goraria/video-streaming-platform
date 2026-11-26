import { Hono } from "hono"
import {
  actCreateVideo,
  actDeleteVideo,
  actGetVideo,
  actGetPublicVideo,
  actListVideoFeed,
  actListVideos,
  actUpdateVideo,
} from "@/controllers/videos"
import { actRecordVideoView } from "@/controllers/video-playback"
import { requireAuth } from "@/middlewares/auth"

export const videosRoutes = new Hono()
videosRoutes.get("/feed", actListVideoFeed)
videosRoutes.get("/view/:id", actGetPublicVideo)
videosRoutes.post("/view/:id", actRecordVideoView)
videosRoutes.get("/", requireAuth(), actListVideos)
videosRoutes.post("/", requireAuth(), actCreateVideo)
videosRoutes.get("/:id", requireAuth(), actGetVideo)
videosRoutes.put("/:id", requireAuth(), actUpdateVideo)
videosRoutes.patch("/:id", requireAuth(), actUpdateVideo)
videosRoutes.delete("/:id", requireAuth(), actDeleteVideo)
