import type { Context } from "hono"
import type { ApiEnv } from "@/utils/interface"
import { rawVideoStorageCredential } from "@/services/gorbox-storage"
export async function actGetStorageCredential(context: Context<ApiEnv>) {
  return context.json(rawVideoStorageCredential(await context.req.json()), 200)
}
