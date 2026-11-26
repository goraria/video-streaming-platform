"use client"
import { useAuth } from "@/hooks/use-auth"

import {
  useInfiniteQuery,
  type InfiniteData,
} from "@gorth-com/primitive/cores/tanstack/query"

import {
  caller,
  createQueryService,
  defineQuery,
  type CallerError,
} from "@/utils/caller"

export const videoFeedPageSize = 24

export type VideoType =
  "video" | "short" | "movie" | "episode" | "trailer" | "extra"

export interface VideoFeedItem {
  video: {
    id: string
    type: VideoType
    title: string
    duration: number
    publishedAt: string | null
    thumbnailUrl: string | null
    views: number
  }
  channel: {
    id: string
    name: string
    handle: string
    avatarUrl: string | null
  }
}

export interface VideoFeedResponse {
  data: VideoFeedItem[]
  pagination: {
    limit: number
    offset: number
    total: number
    pageCount: number
    hasMore: boolean
    nextOffset: number | null
  }
}

export interface VideoDetailResponse {
  video: VideoFeedItem["video"] & {
    originalTitle: string | null
    description: string | null
    languageCode: string | null
    ageRating: string | null
    isPremium: boolean
  }
  channel: VideoFeedItem["channel"] & {
    description: string | null
  }
}

export interface ChannelDetailResponse {
  id: string
  handle: string
  name: string
  description: string | null
  avatarUrl: string | null
  bannerUrl: string | null
  createdAt: string
  subscribers: number
  videos: number
  views: number
}

export interface VideoFeedQuery {
  type?: VideoType
  channel?: string
  category?: string
  family?: "true"
}

export interface ChannelVideoPageQuery {
  handle: string
  pageIndex: number
  pageSize?: number
  type?: VideoType
}

export const videoFeedQueryKey = ["videos", "feed"] as const
export const videoDetailQueryKey = ["videos", "detail"] as const
export const channelDetailQueryKey = ["channels", "detail"] as const
export const channelVideoPageQueryKey = ["channels", "videos"] as const

const videoDetailService = defineQuery<
  VideoDetailResponse,
  { id: string | null; actor: string }
>({
  queryKey: ({ id, actor }) => [...videoDetailQueryKey, id, actor] as const,
  query: ({ id }) => ({
    url: `/internal/catalog/video/view/${id ?? ""}`,
    method: "GET",
    auth: false,
  }),
  queryOptions: ({ id }) => ({
    enabled: Boolean(id),
    staleTime: 60_000,
  }),
})

const channelDetailService = defineQuery<ChannelDetailResponse, string>({
  queryKey: (handle) => [...channelDetailQueryKey, handle] as const,
  query: (handle) => ({
    url: `/internal/catalog/channel/handle/${encodeURIComponent(handle)}`,
    method: "GET",
    auth: false,
  }),
  queryOptions: {
    staleTime: 60_000,
  },
})

const useVideoById = createQueryService(videoDetailService)
export function useVideoByIdQuery(id: string | null) {
  const auth = useAuth()
  return useVideoById({ id, actor: auth.account?.id ?? "guest" })
}
export const useChannelByHandleQuery = createQueryService(channelDetailService)

const channelVideoPageService = defineQuery<
  VideoFeedResponse,
  ChannelVideoPageQuery
>({
  queryKey: ({ handle, pageIndex, pageSize = videoFeedPageSize, type }) =>
    [...channelVideoPageQueryKey, handle, pageIndex, pageSize, type] as const,
  query: ({ handle, pageIndex, pageSize = videoFeedPageSize, type }) => ({
    url: "/internal/catalog/video/feed",
    method: "GET",
    auth: false,
    unwrapData: false,
    params: {
      channel: handle,
      limit: pageSize,
      offset: pageIndex * pageSize,
      type,
    },
  }),
  queryOptions: ({ handle }) => ({
    enabled: Boolean(handle),
    staleTime: 60_000,
  }),
})

export const useChannelVideoPageQuery = createQueryService(
  channelVideoPageService
)

export function useVideoFeedInfiniteQuery(query: VideoFeedQuery = {}) {
  return useInfiniteQuery<
    VideoFeedResponse,
    CallerError,
    InfiniteData<VideoFeedResponse>,
    readonly [
      "videos",
      "feed",
      VideoType | undefined,
      string | undefined,
      string | undefined,
      "true" | undefined,
    ],
    number
  >({
    queryKey: [
      videoFeedQueryKey[0],
      videoFeedQueryKey[1],
      query.type,
      query.channel,
      query.category,
      query.family,
    ],
    initialPageParam: 0,
    queryFn: ({ pageParam, signal }) =>
      caller<VideoFeedResponse>({
        url: "/internal/catalog/video/feed",
        method: "GET",
        auth: false,
        unwrapData: false,
        signal,
        params: {
          limit: videoFeedPageSize,
          offset: pageParam,
          type: query.type,
          channel: query.channel,
          category: query.category,
          family: query.family,
        },
      }),
    getNextPageParam: (lastPage) => lastPage.pagination.nextOffset ?? undefined,
    staleTime: 60_000,
  })
}
