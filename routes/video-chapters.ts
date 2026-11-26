import { Hono } from "hono"
import {
  actCreateVideoChapter,
  actDeleteVideoChapter,
  actGetVideoChapter,
  actListVideoChapters,
  actUpdateVideoChapter,
} from "@/controllers/video-chapters"
import { requireAuth } from "@/middlewares/auth"

export const videoChaptersRoutes = new Hono()
videoChaptersRoutes.get("/", requireAuth(), actListVideoChapters)
videoChaptersRoutes.post("/", requireAuth(), actCreateVideoChapter)
videoChaptersRoutes.get("/:id", requireAuth(), actGetVideoChapter)
videoChaptersRoutes.put("/:id", requireAuth(), actUpdateVideoChapter)
videoChaptersRoutes.patch("/:id", requireAuth(), actUpdateVideoChapter)
videoChaptersRoutes.delete("/:id", requireAuth(), actDeleteVideoChapter)
