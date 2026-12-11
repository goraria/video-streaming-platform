"use client"

import { useQuery } from "@gorth-com/primitive/cores/tanstack/query"
import type { VideoDetailResponse } from "@/queries/videos"
import { fetcher, FetcherError } from "@/utils/fetcher"

export const savedVideosQueryKey = ["saved-videos"] as const

export function useSavedVideos(accountId: string | undefined) {
  return useQuery({
    queryKey: [...savedVideosQueryKey, accountId],
    enabled: Boolean(accountId),
    queryFn: async ({ signal }) => {
      const rows = await fetcher<
        Array<{
          resource: { resourceId: string; application: string }
        }>
      >({
        url: "/external/resource/me/bookmark",
        query: {
          resourceType: "video",
          type: "bookmark",
          limit: 100,
          offset: 0,
        },
        signal,
        toast: false,
      })
      const ids = [
        ...new Set(
          rows
            .filter(({ resource }) => resource.application === "video")
            .map(({ resource }) => resource.resourceId)
        ),
      ]
      const videos: VideoDetailResponse[] = []
      for (let offset = 0; offset < ids.length; offset += 6) {
        const batch = await Promise.all(
          ids.slice(offset, offset + 6).map(async (id) => {
            try {
              const response = await fetcher<{ data: VideoDetailResponse }>({
                url: "/internal/catalog/video/view/" + encodeURIComponent(id),
                unwrapData: false,
                signal,
                toast: false,
              })
              const { video, channel } = response.data
              const thumbnailUrl = video.thumbnailUrl?.startsWith(
                "/catalog/video/"
              )
                ? "/internal" + video.thumbnailUrl
                : video.thumbnailUrl
              return { video: { ...video, thumbnailUrl }, channel }
            } catch (error) {
              if (
                error instanceof FetcherError &&
                (error.status === 403 || error.status === 404)
              )
                return null
              throw error
            }
          })
        )
        for (const video of batch) {
          if (video) videos.push(video)
        }
      }
      return videos
    },
  })
}
