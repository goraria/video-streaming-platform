import { Hono } from "hono"
import {
  actCreateVideoUpload,
  actDeleteVideoUpload,
  actGetVideoUpload,
  actListVideoUploads,
  actUpdateVideoUpload,
} from "@/controllers/video-uploads"
import { requireAuth } from "@/middlewares/auth"

export const videoUploadsRoutes = new Hono()
videoUploadsRoutes.get("/", requireAuth(), actListVideoUploads)
videoUploadsRoutes.post("/", requireAuth(), actCreateVideoUpload)
videoUploadsRoutes.get("/:id", requireAuth(), actGetVideoUpload)
videoUploadsRoutes.put("/:id", requireAuth(), actUpdateVideoUpload)
videoUploadsRoutes.patch("/:id", requireAuth(), actUpdateVideoUpload)
videoUploadsRoutes.delete("/:id", requireAuth(), actDeleteVideoUpload)
