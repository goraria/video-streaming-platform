import { Hono } from "hono"
import {
  actCreateVideoAsset,
  actDeleteVideoAsset,
  actGetVideoAsset,
  actListVideoAssets,
  actUpdateVideoAsset,
} from "@/controllers/video-assets"
import { requireAuth } from "@/middlewares/auth"

export const videoAssetsRoutes = new Hono()
videoAssetsRoutes.get("/", requireAuth(), actListVideoAssets)
videoAssetsRoutes.post("/", requireAuth(), actCreateVideoAsset)
videoAssetsRoutes.get("/:id", requireAuth(), actGetVideoAsset)
videoAssetsRoutes.put("/:id", requireAuth(), actUpdateVideoAsset)
videoAssetsRoutes.patch("/:id", requireAuth(), actUpdateVideoAsset)
videoAssetsRoutes.delete("/:id", requireAuth(), actDeleteVideoAsset)
