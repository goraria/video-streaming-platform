"use client"

import {
  useInfiniteQuery,
  type InfiniteData,
} from "@gorth-com/primitive/cores/tanstack/query"

import {
  fetcher,
  createQuery,
  type FetcherError,
  defineQuery,
} from "@/utils/fetcher"
import type { VideoType } from "@/queries/videos"

export type SearchResultType = VideoType | "series"

export interface SearchResult {
  id: string
  type: SearchResultType
  title: string
  description: string | null
  thumbnailUrl: string | null
  duration: number
  publishedAt: string | null
  channel: {
    id: string
    name: string
    handle: string
    avatarUrl: string | null
  }
}

export interface SearchResponse {
  data: SearchResult[]
  pagination: {
    limit: number
    offset: number
    total: number
    hasMore: boolean
    nextOffset: number | null
  }
}

export interface SearchQuery {
  query: string
  type?: SearchResultType | "all"
  limit?: number
  offset?: number
}

export const searchQueryKey = ["search"] as const

const searchService = defineQuery<SearchResponse, SearchQuery>({
  queryKey: (input) =>
    [
      ...searchQueryKey,
      input.query,
      input.type ?? "all",
      input.limit ?? 24,
      input.offset ?? 0,
    ] as const,
  query: (input) => ({
    url: "/internal/catalog/search",
    method: "GET",
    auth: false,
    unwrapData: false,
    query: {
      query: input.query,
      type: input.type === "all" ? undefined : input.type,
      limit: input.limit ?? 24,
      offset: input.offset ?? 0,
    },
  }),
  queryOptions: (input) => ({
    enabled: input.query.trim().length > 0,
    staleTime: 60_000,
  }),
})

export const useSearchQuery = createQuery(searchService)

export function useSearchInfiniteQuery({
  query,
  type = "all",
  limit = 24,
}: Omit<SearchQuery, "offset">) {
  return useInfiniteQuery<
    SearchResponse,
    FetcherError,
    InfiniteData<SearchResponse>,
    readonly ["search", string, SearchResultType | "all", number],
    number
  >({
    queryKey: ["search", query, type, limit],
    enabled: query.trim().length > 0,
    initialPageParam: 0,
    queryFn: ({ pageParam, signal }) =>
      fetcher<SearchResponse>({
        url: "/internal/catalog/search",
        method: "GET",
        auth: false,
        unwrapData: false,
        signal,
        query: {
          query,
          type: type === "all" ? undefined : type,
          limit,
          offset: pageParam,
        },
      }),
    getNextPageParam: (lastPage) => lastPage.pagination.nextOffset ?? undefined,
    staleTime: 60_000,
  })
}
