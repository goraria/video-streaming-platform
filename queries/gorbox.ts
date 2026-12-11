"use client"
import { fetcher } from "@/utils/fetcher"
export async function gorboxRequest<T>(
  path: string,
  method: "GET" | "POST" | "PATCH" | "PUT" | "DELETE" = "GET",
  body?: unknown
): Promise<T> {
  return fetcher<T>({
    url: "/internal/catalog" + path,
    method,
    body,
    unwrapData: false,
    toast: false,
  })
}
export interface StudioVideo {
  id: string
  title: string
  description: string
  type: string
  channel_id: string
  visibility: string
  status: string
  version: number
  duration: number
  media_asset_id: string | null
}
export interface StudioChannel {
  id: string
  name: string
  handle: string
}
