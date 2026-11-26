import { Hono } from "hono"

import { actListVideoRecommendations } from "@/controllers/recommendations"

export const recommendationsRoutes = new Hono()
recommendationsRoutes.get("/", actListVideoRecommendations)
