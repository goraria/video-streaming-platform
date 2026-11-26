import { Hono } from "hono"
import {
  actCreateVideoCaption,
  actDeleteVideoCaption,
  actGetVideoCaption,
  actListVideoCaptions,
  actUpdateVideoCaption,
} from "@/controllers/video-captions"
import { requireAuth } from "@/middlewares/auth"

export const videoCaptionsRoutes = new Hono()
videoCaptionsRoutes.get("/", requireAuth(), actListVideoCaptions)
videoCaptionsRoutes.post("/", requireAuth(), actCreateVideoCaption)
videoCaptionsRoutes.get("/:id", requireAuth(), actGetVideoCaption)
videoCaptionsRoutes.put("/:id", requireAuth(), actUpdateVideoCaption)
videoCaptionsRoutes.patch("/:id", requireAuth(), actUpdateVideoCaption)
videoCaptionsRoutes.delete("/:id", requireAuth(), actDeleteVideoCaption)
