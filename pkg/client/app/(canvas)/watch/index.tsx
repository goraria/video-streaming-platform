"use client"

import React, { useEffect, useMemo, useRef } from "react"
import { Card } from "@gorth/primitive/default/card"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@gorth/primitive/default/accordion"
import { VideoPlaceHolder } from "@/components/video"
import { VideoPlayer } from "@/components/player/view"
import { resolveWatchTarget, type WatchQuery } from "@/utils/watch"
import {
  formatCompactNumber,
  formatRelativeDate,
  formatVideoDuration,
} from "@/utils/formatter"
import { useVideoByIdQuery } from "@/services/videos"
import { useVideoRecommendationsInfiniteQuery } from "@/services/recommendations"
import { Spinner } from "@gorth/primitive/pattern/spinner"
import { muxPlaybackId } from "@/utils/environment"
import {
  VideoComments,
  VideoInteractionActions,
} from "@/features/watch/interactions"
import { useVideoPlaybackTracker } from "@/features/watch/use-playback-tracker"
import { useAuth } from "@/hooks/use-auth"

export default function Watch({ query }: { query: WatchQuery }) {
  const auth = useAuth()
  const playbackId = muxPlaybackId
  const target = resolveWatchTarget(query)
  const videoQuery = useVideoByIdQuery(target?.id ?? null)
  const recommendationQuery = useVideoRecommendationsInfiniteQuery(target?.id)
  const {
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = recommendationQuery
  const recommendationSentinelRef = useRef<HTMLDivElement>(null)
  const detail = videoQuery.data
  const video = detail?.video
  const channel = detail?.channel
  const playbackTracker = useVideoPlaybackTracker({
    authenticated: auth.authenticated,
    videoId: video?.id ?? null,
  })
  const suggestions = useMemo(
    () => recommendationQuery.data?.pages.flatMap((page) => page.data) ?? [],
    [recommendationQuery.data]
  )

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" })
    })

    return () => window.cancelAnimationFrame(frame)
  }, [target?.id, target?.type])

  useEffect(() => {
    const sentinel = recommendationSentinelRef.current

    if (
      !sentinel ||
      !hasNextPage ||
      isFetchingNextPage
    ) {
      return
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) void fetchNextPage()
      },
      { rootMargin: "240px 0px" }
    )

    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  ])

  if (target && videoQuery.isLoading) {
    return (
      <div className="flex min-h-96 items-center justify-center">
        <Spinner size={32} variant="infinite" />
      </div>
    )
  }

  if (target && (videoQuery.isError || !detail)) {
    return (
      <div className="flex min-h-96 items-center justify-center text-sm text-destructive">
        {videoQuery.error?.message ?? "Video not found"}
      </div>
    )
  }

  return (
    <div className="min-w-0 overflow-x-clip">
      <div className="3xl:grid-cols-6 lg:grid-cols-single grid min-w-0 gap-6 xl:grid-cols-4 2xl:grid-cols-5">
        <div className="3xl:col-span-5 flex min-w-0 flex-col gap-4 lg:col-span-3 2xl:col-span-4">
          <div
            className="aspect-video overflow-hidden"
            data-content-id={target?.id}
            data-content-type={target?.type}
          >
            <VideoPlayer
              key={target?.id ?? "preview"}
              playbackId={detail ? video?.playbackId : playbackId}
              src={video?.sourceUrl ?? ""} // "https://v5.streamvsmov.com/stream/e8934cca-5010-49db-a414-69b9ce9bd9ba/master.m3u8"
              poster={video?.thumbnailUrl ?? "/logo/icon.png"}
              title={video?.title ?? "Gorth video"}
              viewerUserId={auth.account?.id}
              onPlay={playbackTracker.onPlay}
              onPause={playbackTracker.onPause}
              onTimeUpdate={playbackTracker.onTimeUpdate}
              onEnded={playbackTracker.onEnded}
            />
          </div>
          <div className="flex flex-col gap-4">
            <h1 className="text-lg font-semibold">
              {video?.title ?? "Select a video to start watching"}
            </h1>
            {video?.id ? (
              <VideoInteractionActions
                videoId={video.id}
                channel={{
                  id: channel?.id,
                  avatar: channel?.avatarUrl ?? undefined,
                  name: channel?.name ?? "Gorth Studio",
                  handle: channel?.handle ?? "gorth-studio",
                }}
              />
            ) : null}
          </div>

          <Card className="gap-2 p-4">
            <Accordion className="w-full">
              <AccordionItem value="description">
                <div className="flex items-center justify-between gap-4">
                  <div className="text-sm text-muted-foreground">
                    {formatCompactNumber(video?.views)} views •{" "}
                    {formatRelativeDate(video?.publishedAt)}
                  </div>
                  <AccordionTrigger className="flex-none items-center gap-2 p-0 text-sm hover:no-underline">
                    Description
                  </AccordionTrigger>
                </div>
                <AccordionContent className="h-auto space-y-2 p-0 pt-2 text-sm text-muted-foreground">
                  <p>{video?.description ?? "No description provided."}</p>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </Card>
          {video?.id ? <VideoComments videoId={video.id} /> : null}
        </div>

        <aside className="flex flex-col gap-4 lg:col-span-1">
          <div className="flex flex-col gap-3">
            {suggestions.map((item) => (
              <VideoPlaceHolder
                key={item.video.id}
                layout="side"
                size="md"
                metadataPosition="below"
                video={{
                  id: item.video.id,
                  playbackId: item.video.playbackId,
                  thumbnail: item.video.thumbnailUrl ?? "",
                  title: item.video.title,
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
                badge={item.video.type}
              />
            ))}
            {recommendationQuery.isLoading ||
            recommendationQuery.isFetchingNextPage ||
            recommendationQuery.hasNextPage ? (
              <div
                ref={recommendationSentinelRef}
                className="flex min-h-12 items-center justify-center"
                aria-live="polite"
              >
                {recommendationQuery.isLoading ||
                recommendationQuery.isFetchingNextPage ? (
                  <Spinner size={24} variant="infinite" />
                ) : null}
              </div>
            ) : null}
          </div>
        </aside>
      </div>
    </div>
  )
}
