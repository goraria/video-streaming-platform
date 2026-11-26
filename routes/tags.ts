import { Hono } from "hono"
import {
  actCreateTag,
  actDeleteTag,
  actGetTag,
  actListTags,
  actUpdateTag,
} from "@/controllers/tags"
import { requireAuth } from "@/middlewares/auth"

export const tagsRoutes = new Hono()
tagsRoutes.get("/", requireAuth(), actListTags)
tagsRoutes.post("/", requireAuth(), actCreateTag)
tagsRoutes.get("/:id", requireAuth(), actGetTag)
tagsRoutes.put("/:id", requireAuth(), actUpdateTag)
tagsRoutes.patch("/:id", requireAuth(), actUpdateTag)
tagsRoutes.delete("/:id", requireAuth(), actDeleteTag)
