"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Button } from "@gorth-com/primitive/custom/button"
import { Spinner } from "@gorth-com/primitive/pattern/spinner"

import { VideoPlaceHolder } from "@/components/video"
import { formatRelativeDate, formatVideoDuration } from "@/utils/formatter"
import { createArtworkFallbackUrl } from "@/utils/artwork"
import { useVideoFeedInfiniteQuery, type VideoType } from "@/queries/videos"

const filters: Array<{ label: string; value?: VideoType }> = [
  { label: "All" },
  { label: "Videos", value: "video" },
  { label: "Shorts", value: "short" },
  { label: "Movies", value: "movie" },
  { label: "Episodes", value: "episode" },
]

export interface VideoFeedProps {
  initialType?: VideoType
  showFilters?: boolean
  category?: string
  family?: boolean
}

export function VideoFeed({
  initialType,
  showFilters = true,
  category,
  family = false,
}: VideoFeedProps = {}) {
  const [type, setType] = useState<VideoType | undefined>(initialType)
  const sentinelRef = useRef<HTMLDivElement>(null)
  const {
    data,
    error,
    fetchNextPage,
    hasNextPage,
    isError,
    isFetchingNextPage,
    isLoading,
  } = useVideoFeedInfiniteQuery({
    type,
    category,
    ...(family ? { family: "true" as const } : {}),
  })
  const videos = useMemo(
    () =>
      Array.from(
        new Map(
          (data?.pages.flatMap((page) => page.data) ?? []).map((item) => [
            item.video.id,
            item,
          ])
        ).values()
      ),
    [data]
  )

  useEffect(() => {
    const sentinel = sentinelRef.current

    if (!sentinel || !hasNextPage || isFetchingNextPage) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return

        void fetchNextPage()
      },
      { rootMargin: "320px 0px" }
    )

    observer.observe(sentinel)

    return () => observer.disconnect()
  }, [fetchNextPage, hasNextPage, isFetchingNextPage])

  return (
    <div className="flex flex-1 flex-col gap-6">
      {showFilters ? (
        <div className="flex max-w-full justify-start gap-2 overflow-x-auto pb-1">
          {filters.map((item) => (
            <Button
              key={item.label}
              size="sm"
              variant={type === item.value ? "default" : "outline"}
              className="shrink-0"
              onClick={() => setType(item.value)}
            >
              {item.label}
            </Button>
          ))}
        </div>
      ) : null}

      <section className="grid grid-cols-4 gap-6 sm:grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {videos.map((item, index) => (
          <VideoPlaceHolder
            key={item.video.id}
            layout="below"
            size="md"
            thumbnailLoading={index === 0 ? "eager" : "lazy"}
            video={{
              id: item.video.id,
              title: item.video.title,
              thumbnail:
                item.video.thumbnailUrl ??
                createArtworkFallbackUrl(item.video.id),
              duration: formatVideoDuration(item.video.duration),
              publishedAt: formatRelativeDate(item.video.publishedAt),
              views: item.video.views,
            }}
            channel={{
              id: item.channel.id,
              name: item.channel.name,
              handle: item.channel.handle,
              avatar: item.channel.avatarUrl ?? undefined,
            }}
          />
        ))}
      </section>

      {isError ? (
        <p className="py-8 text-center text-sm text-destructive">
          {error.message}
        </p>
      ) : null}

      <div
        ref={sentinelRef}
        className="flex min-h-20 items-center justify-center"
        aria-live="polite"
      >
        {isLoading || isFetchingNextPage ? (
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <Spinner aria-hidden="true" size={28} variant="infinite" />
            <span>Loading 24 more videos...</span>
          </div>
        ) : hasNextPage ? (
          <span className="sr-only">Scroll to load more videos</span>
        ) : videos.length ? (
          <p className="text-sm text-muted-foreground">
            You have reached the end of this collection.
          </p>
        ) : null}
      </div>
    </div>
  )
}
