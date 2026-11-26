"use client"
import { gorboxRequest } from "@/queries/gorbox"

export interface VideoDelivery {
  url: string
  expiresIn: number
}

// Renew only when another range request needs a fresh signature; avoid restarting
// a healthy buffered video on a timer. The owning API rechecks current access.
export function createVideoDeliveryRenewal(
  id: string,
  initial: VideoDelivery,
  now: () => number = Date.now
) {
  let expiresAt = now() + initial.expiresIn * 1000
  let pending: Promise<VideoDelivery> | null = null
  return {
    expired: () => now() >= expiresAt - 10000,
    renew() {
      if (pending) return pending
      pending = gorboxRequest<{ data: VideoDelivery }>(
        "/video/" + id + "/delivery"
      )
        .then(({ data }) => {
          expiresAt = now() + data.expiresIn * 1000
          return data
        })
        .finally(() => {
          pending = null
        })
      return pending
    },
  }
}
