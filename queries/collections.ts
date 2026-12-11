"use client"

import { useQuery } from "@gorth-com/primitive/cores/tanstack/query"
import { useAuth } from "@/hooks/use-auth"
import { fetcher } from "@/utils/fetcher"
import { isUuid } from "@/utils/watch"
import type { VideoDetailResponse, VideoFeedItem } from "@/queries/videos"

export interface CollectionEntry extends VideoFeedItem {
  video_id: string
  season?: number
  season_id?: string
  season_title?: string
  number?: number
  video: VideoDetailResponse["video"]
}

interface CollectionResponse {
  playlist?: { name: string; description: string | null }
  series?: {
    title: string
    description: string | null
    original_title: string | null
    original_language: string | null
    age_rating: string | null
    release_date: string | null
    published_at: string | null
    poster_url: string | null
    backdrop_url: string | null
    is_premium: boolean
    is_featured: boolean
    channel_id: string
    channel_name: string
    handle: string
    avatar_url: string | null
    categories: string[]
  }
  data: CollectionEntry[]
}

interface MovieDetailResponse extends VideoDetailResponse {
  movie?: {
    tagline: string | null
    release_date: string | null
    country_code: string | null
    categories: string[]
    tags: string[]
  }
}

export function useVideoCollection(kind: "series" | "playlist", id: string) {
  const auth = useAuth()
  return useQuery({
    queryKey: ["gorbox", auth.account?.id ?? "guest", kind, id],
    queryFn: ({ signal }) =>
      fetcher<CollectionResponse>({
        url: `/internal/catalog/${kind}/${id}`,
        unwrapData: false,
        signal,
        toast: false,
      }),
    enabled: isUuid(id),
  })
}

export function useMovieInfo(id: string) {
  const auth = useAuth()
  return useQuery({
    queryKey: ["gorbox", auth.account?.id ?? "guest", "movie-info", id],
    queryFn: ({ signal }) =>
      fetcher<MovieDetailResponse>({
        url: `/internal/catalog/video/view/${id}`,
        query: { movie: "true" },
        signal,
        toast: false,
      }),
    enabled: isUuid(id),
  })
}
