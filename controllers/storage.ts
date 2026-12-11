import type { Event } from "@/modules/utils/interface"
import { rawVideoStorageCredential } from "@/services/gorbox-storage"
export async function actGetStorageCredential(context: Event) {
  return context.json(rawVideoStorageCredential(await context.req.json()), 200)
}
