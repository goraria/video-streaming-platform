import "server-only"
import { Hono } from "hono"

import { videoMachineAuth } from "@/middlewares"


import { actGetStorageCredential } from "@/controllers/storage"
export const internalRoutes = new Hono()
internalRoutes.post(
  "/storage/credential",
  videoMachineAuth(true),
  actGetStorageCredential
)
