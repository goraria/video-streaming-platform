"use client"


import { createQuery, defineQuery } from "@/utils/fetcher"

export interface MyChannelResponse {
  id: string
  handle: string
  name: string
  description: string | null
  avatarUrl: string | null
  bannerUrl: string | null
  visibility: "public" | "private"
}

export interface MyChannelQuery {
  enabled: boolean
  userId?: string | null
}

const myChannelService = defineQuery<MyChannelResponse, MyChannelQuery>({
  queryKey: ({ userId }) => ["channels", "me", userId] as const,
  query: {
    url: "/internal/catalog/channel/me",
    method: "GET",
  },
  queryOptions: ({ enabled, userId }) => ({
    enabled: enabled && Boolean(userId),
    staleTime: 60_000,
    retry: false,
  }),
})

export const useMyChannelQuery = createQuery(myChannelService)
