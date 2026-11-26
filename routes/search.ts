import { Hono } from "hono"
import { actSearch } from "@/controllers/search"

export const searchRoutes = new Hono()
searchRoutes.get("/", actSearch)
