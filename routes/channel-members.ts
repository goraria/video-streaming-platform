import { Hono } from "hono"
import {
  actCreateChannelMember,
  actDeleteChannelMember,
  actGetChannelMember,
  actListChannelMembers,
  actUpdateChannelMember,
} from "@/controllers/channel-members"
import { requireAuth } from "@/middlewares/auth"

export const channelMembersRoutes = new Hono()
channelMembersRoutes.get("/", requireAuth(), actListChannelMembers)
channelMembersRoutes.post("/", requireAuth(), actCreateChannelMember)
channelMembersRoutes.get("/:channelId/:userId", requireAuth(), actGetChannelMember)
channelMembersRoutes.put(
  "/:channelId/:userId",
  requireAuth(),
  actUpdateChannelMember
)
channelMembersRoutes.patch(
  "/:channelId/:userId",
  requireAuth(),
  actUpdateChannelMember
)
channelMembersRoutes.delete(
  "/:channelId/:userId",
  requireAuth(),
  actDeleteChannelMember
)
