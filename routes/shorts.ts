import { Hono } from "hono"
import {
  actCreateShort,
  actDeleteShort,
  actGetShort,
  actListShorts,
  actUpdateShort,
} from "@/controllers/shorts"
import { requireAuth } from "@/middlewares/auth"

export const shortsRoutes = new Hono()
shortsRoutes.get("/", requireAuth(), actListShorts)
shortsRoutes.post("/", requireAuth(), actCreateShort)
shortsRoutes.get("/:id", requireAuth(), actGetShort)
shortsRoutes.put("/:id", requireAuth(), actUpdateShort)
shortsRoutes.patch("/:id", requireAuth(), actUpdateShort)
shortsRoutes.delete("/:id", requireAuth(), actDeleteShort)
