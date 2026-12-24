import { rawBackgroundCallback } from "@/services/background"
export const runtime = "nodejs"
export const maxDuration = 300
export const POST = (request: Request) => rawBackgroundCallback(request)
