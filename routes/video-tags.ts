import { Hono } from "hono"
import {
  actCreateVideoTag,
  actDeleteVideoTag,
  actGetVideoTag,
  actListVideoTags,
  actUpdateVideoTag,
} from "@/controllers/video-tags"
import { requireAuth } from "@/middlewares/auth"

export const videoTagsRoutes = new Hono()
videoTagsRoutes.get("/", requireAuth(), actListVideoTags)
videoTagsRoutes.post("/", requireAuth(), actCreateVideoTag)
videoTagsRoutes.get("/:videoId/:tagId", requireAuth(), actGetVideoTag)
videoTagsRoutes.put("/:videoId/:tagId", requireAuth(), actUpdateVideoTag)
videoTagsRoutes.patch("/:videoId/:tagId", requireAuth(), actUpdateVideoTag)
videoTagsRoutes.delete("/:videoId/:tagId", requireAuth(), actDeleteVideoTag)
