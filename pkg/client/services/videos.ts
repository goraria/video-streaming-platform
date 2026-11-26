"use client"

/* eslint-disable react-hooks/rules-of-hooks -- Service definitions build hooks without executing them. */

import {
  useInfiniteQuery,
  type InfiniteData,
} from "@gorth/primitive/cores/tanstack/query"

import {
  caller,
  createQueryService,
  useQuery,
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
    playbackId: string | null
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
    sourceUrl: string | null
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
}

export interface ChannelVideoPageQuery {
  handle: string
  pageIndex: number
  pageSize?: number
  type?: VideoType
}

export interface VideoPlaybackInput {
  videoId: string
  sessionId: string
  positionSeconds: number
  watchedSeconds: number
  durationSeconds: number | null
}

type VideoPlaybackBody = Omit<VideoPlaybackInput, "videoId">

export const videoFeedQueryKey = ["videos", "feed"] as const
export const videoDetailQueryKey = ["videos", "detail"] as const
export const channelDetailQueryKey = ["channels", "detail"] as const
export const channelVideoPageQueryKey = ["channels", "videos"] as const

const videoDetailService = useQuery<VideoDetailResponse, string | null>({
  queryKey: (id) => [...videoDetailQueryKey, id] as const,
  query: (id) => ({
    url: `/video/view/${id ?? ""}`,
    method: "GET",
    auth: false,
  }),
  queryOptions: (id) => ({
    enabled: Boolean(id),
    staleTime: 60_000,
  }),
})

const channelDetailService = useQuery<ChannelDetailResponse, string>({
  queryKey: (handle) => [...channelDetailQueryKey, handle] as const,
  query: (handle) => ({
    url: `/channel/handle/${encodeURIComponent(handle)}`,
    method: "GET",
    auth: false,
  }),
  queryOptions: {
    staleTime: 60_000,
  },
})

export const useVideoByIdQuery = createQueryService(videoDetailService)
export const useChannelByHandleQuery = createQueryService(channelDetailService)

const channelVideoPageService = useQuery<
  VideoFeedResponse,
  ChannelVideoPageQuery
>({
  queryKey: ({ handle, pageIndex, pageSize = videoFeedPageSize, type }) =>
    [...channelVideoPageQueryKey, handle, pageIndex, pageSize, type] as const,
  query: ({ handle, pageIndex, pageSize = videoFeedPageSize, type }) => ({
    url: "/video/feed",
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

export function recordQualifiedVideoView({
  videoId,
  ...body
}: VideoPlaybackInput) {
  return caller<{ counted: boolean; reason?: string }, VideoPlaybackBody>({
    url: `/video/view/${encodeURIComponent(videoId)}`,
    method: "POST",
    auth: false,
    body,
    keepalive: true,
  })
}

export function recordVideoWatchProgress({
  videoId,
  ...body
}: VideoPlaybackInput) {
  return caller<unknown, VideoPlaybackBody>({
    url: `/watch-history/progress/${encodeURIComponent(videoId)}`,
    method: "POST",
    body,
    keepalive: true,
  })
}

export function useVideoFeedInfiniteQuery(query: VideoFeedQuery = {}) {
  return useInfiniteQuery<
    VideoFeedResponse,
    CallerError,
    InfiniteData<VideoFeedResponse>,
    readonly ["videos", "feed", VideoType | undefined, string | undefined],
    number
  >({
    queryKey: [
      videoFeedQueryKey[0],
      videoFeedQueryKey[1],
      query.type,
      query.channel,
    ],
    initialPageParam: 0,
    queryFn: ({ pageParam, signal }) =>
      caller<VideoFeedResponse>({
        url: "/video/feed",
        method: "GET",
        auth: false,
        unwrapData: false,
        signal,
        params: {
          limit: videoFeedPageSize,
          offset: pageParam,
          type: query.type,
          channel: query.channel,
        },
      }),
    getNextPageParam: (lastPage) => lastPage.pagination.nextOffset ?? undefined,
    staleTime: 60_000,
  })
}
