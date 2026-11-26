import { Hono } from "hono"
import {
  actCreateVideoImage,
  actDeleteVideoImage,
  actGetVideoImage,
  actListVideoImages,
  actUpdateVideoImage,
} from "@/controllers/video-images"
import { requireAuth } from "@/middlewares/auth"

export const videoImagesRoutes = new Hono()
videoImagesRoutes.get("/", requireAuth(), actListVideoImages)
videoImagesRoutes.post("/", requireAuth(), actCreateVideoImage)
videoImagesRoutes.get("/:id", requireAuth(), actGetVideoImage)
videoImagesRoutes.put("/:id", requireAuth(), actUpdateVideoImage)
videoImagesRoutes.patch("/:id", requireAuth(), actUpdateVideoImage)
videoImagesRoutes.delete("/:id", requireAuth(), actDeleteVideoImage)
