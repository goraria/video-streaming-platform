import type { Event } from "@/modules/utils/interface"
import { rawGetOAuthProtectedResourceMetadata } from "@/services/sso"
export function actHealth(context: Event) {
  return context.json({ status: "ok" })
}
export function actProtectedResourceMetadata(context: Event) {
  return context.json(rawGetOAuthProtectedResourceMetadata())
}
