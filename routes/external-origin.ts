import { Hono } from "hono";
import type { Binding } from "@/modules/utils/interface";
import {
  actCreateExternalOrigin,
  actGetExternalOrigin,
  actListExternalOrigins,
  actUpdateExternalOrigin,
} from "@/controllers/external-origin";
import { requireAuth } from "@/middlewares/auth";
import { requireExternalOriginAdmin } from "@/middlewares/external-origin-admin";

export const externalOriginRoutes = new Hono<Binding>();
externalOriginRoutes.get("/", requireAuth(), requireExternalOriginAdmin(), actListExternalOrigins);
externalOriginRoutes.get("/:id", requireAuth(), requireExternalOriginAdmin(), actGetExternalOrigin);
externalOriginRoutes.post("/", requireAuth({ freshProfile: true }), requireExternalOriginAdmin(), actCreateExternalOrigin);
externalOriginRoutes.patch("/:id", requireAuth({ freshProfile: true }), requireExternalOriginAdmin(), actUpdateExternalOrigin);
