"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Button } from "@gorth-com/primitive/custom/button"
import Link from "next/link"
import { Spinner } from "@gorth-com/primitive/pattern/spinner"
import { Badge } from "@gorth-com/primitive/custom/badge"
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@gorth-com/primitive/default/card"
import {
  Empty,
  EmptyHeader,
  EmptyTitle,
} from "@gorth-com/primitive/default/empty"
import { cn } from "@gorth-com/primitive/cores/cn"

import { VideoPlaceHolder, VideoThumbnail } from "@/components/video"
import { formatRelativeDate, formatVideoDuration } from "@/utils/formatter"
import { createArtworkFallbackUrl } from "@/utils/artwork"
import {
  useVideoFeedInfiniteQuery,
  type VideoFeedItem,
  type VideoType,
} from "@/queries/videos"
import { videoFeedFilters as filters } from "@/utils/renderer"



export interface VideoFeedProps {
  initialType?: VideoType
  showFilters?: boolean
  category?: string
  family?: boolean
  featured?: boolean
}

function formatFeedVideo({ video }: VideoFeedItem) {
  return {
    id: video.id,
    title: video.title,
    thumbnail: video.thumbnailUrl ?? createArtworkFallbackUrl(video.id),
    duration: formatVideoDuration(video.duration),
    publishedAt: formatRelativeDate(video.publishedAt),
    views: video.views,
  }
}

export function VideoFeed({
  initialType,
  showFilters = true,
  category,
  family = false,
  featured = false,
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
  const featuredItem = featured ? videos[0] : undefined
  const gridItems = featuredItem ? videos.slice(1) : videos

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

      {featuredItem && (
        <Card className="grid gap-0 overflow-hidden py-0 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)]">
          <VideoThumbnail
            video={formatFeedVideo(featuredItem)}
            loading="eager"
          />
          <CardHeader className="flex flex-col justify-center gap-4 p-6">
            <Badge variant="secondary" className="w-fit">
              Featured
            </Badge>
            <CardTitle>
              <h2 className="text-xl">{featuredItem.video.title}</h2>
            </CardTitle>
            <CardDescription>{featuredItem.channel.name}</CardDescription>
            <Button
              className="w-fit"
              nativeButton={false}
              render={<Link href={`/watch?id=${featuredItem.video.id}`} />}
            >
              Watch now
            </Button>
          </CardHeader>
        </Card>
      )}
      {featuredItem && gridItems.length > 0 && (
        <h2 className="text-lg font-semibold">More videos</h2>
      )}
      <section
        className={cn(
          "grid grid-cols-1 gap-6 sm:grid-cols-2",
          type === "short"
            ? "md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
            : "xl:grid-cols-3 2xl:grid-cols-4"
        )}
      >
        {gridItems.map((item, index) => (
          <VideoPlaceHolder
            key={item.video.id}
            layout="below"
            orientation={
              item.video.type === "short" ? "vertical" : "horizontal"
            }
            size="md"
            thumbnailLoading={index === 0 ? "eager" : "lazy"}
            video={formatFeedVideo(item)}
            channel={{
              id: item.channel.id,
              name: item.channel.name,
              handle: item.channel.handle,
              avatar: item.channel.avatarUrl ?? undefined,
            }}
          />
        ))}
      </section>
      {!isLoading && !isError && !hasNextPage && videos.length === 0 && (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>No videos available</EmptyTitle>
          </EmptyHeader>
        </Empty>
      )}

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
