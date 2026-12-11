"use client"

import {
  useInfiniteQuery,
  type InfiniteData,
} from "@gorth-com/primitive/cores/tanstack/query"

import { fetcher, type FetcherError } from "@/utils/fetcher"
import type { VideoFeedItem } from "@/queries/videos"

export const recommendationBatchSize = 8
export const maximumRecommendations = 24

export interface RecommendationResponse {
  data: VideoFeedItem[]
  pagination: {
    limit: number
    offset: number
    hasMore: boolean
    nextOffset: number | null
  }
}

export function useVideoRecommendationsInfiniteQuery(videoId?: string | null) {
  return useInfiniteQuery<
    RecommendationResponse,
    FetcherError,
    InfiniteData<RecommendationResponse>,
    readonly ["recommendations", string | null | undefined],
    number
  >({
    queryKey: ["recommendations", videoId],
    enabled: Boolean(videoId),
    initialPageParam: 0,
    queryFn: ({ pageParam, signal }) =>
      fetcher<RecommendationResponse>({
        url: "/internal/catalog/recommendation",
        method: "GET",
        auth: false,
        unwrapData: false,
        signal,
        query: {
          video: videoId,
          limit: recommendationBatchSize,
          offset: pageParam,
        },
      }),
    getNextPageParam: (lastPage) => lastPage.pagination.nextOffset ?? undefined,
    staleTime: 60_000,
  })
}
