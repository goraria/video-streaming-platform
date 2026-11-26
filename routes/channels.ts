import { Hono } from "hono"
import {
  actCreateChannel,
  actDeleteChannel,
  actGetChannel,
  actGetMyChannel,
  actGetPublicChannelByHandle,
  actListChannels,
  actUpdateChannel,
} from "@/controllers/channels"
import { requireAuth } from "@/middlewares/auth"

export const channelsRoutes = new Hono()
channelsRoutes.get("/handle/:handle", actGetPublicChannelByHandle)
channelsRoutes.get("/me", requireAuth(), actGetMyChannel)
channelsRoutes.get("/", requireAuth(), actListChannels)
channelsRoutes.post("/", requireAuth(), actCreateChannel)
channelsRoutes.get("/:id", requireAuth(), actGetChannel)
channelsRoutes.put("/:id", requireAuth(), actUpdateChannel)
channelsRoutes.patch("/:id", requireAuth(), actUpdateChannel)
channelsRoutes.delete("/:id", requireAuth(), actDeleteChannel)
