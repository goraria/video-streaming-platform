import { Hono } from "hono";
import { actCheckServiceHealth } from "@/controllers/service-health";

export const serviceHealthRoutes = new Hono();

serviceHealthRoutes.get("/external/:endpoint/health", actCheckServiceHealth);
