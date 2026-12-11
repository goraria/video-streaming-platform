"use client"

import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  Clock,
  ListVideo,
  Play,
  Shuffle,
  ThumbsUp,
} from "@gorth-com/primitive/cores/lucide"
import { Badge } from "@gorth-com/primitive/custom/badge"
import { Button } from "@gorth-com/primitive/custom/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@gorth-com/primitive/default/card"
import {
  Empty,
  EmptyContent,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@gorth-com/primitive/default/empty"
import { Spinner } from "@gorth-com/primitive/pattern/spinner"
import { VideoPlaceHolder } from "@/components/video"
import { useAuth } from "@/hooks/use-auth"
import { useSavedVideos } from "@/queries/saved-videos"
import { createArtworkFallbackUrl, resolveArtworkUrl } from "@/utils/artwork"
import { formatRelativeDate, formatVideoDuration } from "@/utils/formatter"
import { buildWatchHref } from "@/utils/watch"

export function VideoSaved() {
  const auth = useAuth()
  const router = useRouter()
  const saved = useSavedVideos(
    auth.authenticated ? auth.account?.id : undefined
  )
  const videos = saved.data ?? []
  const cover = videos[0]?.video

  return (
    <div className="grid items-start gap-6 lg:grid-cols-3">
      <aside className="lg:sticky lg:top-20">
        <Card>
          <CardHeader>
            <div className="relative mb-4 grid aspect-video place-items-center overflow-hidden rounded-lg bg-muted">
              {cover ? (
                <Image
                  src={resolveArtworkUrl(cover.thumbnailUrl, cover.id)}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 33vw, 100vw"
                  className="object-cover"
                  unoptimized
                />
              ) : (
                <Clock
                  className="size-10 text-muted-foreground"
                  aria-hidden="true"
                />
              )}
              {saved.isSuccess && (
                <Badge
                  variant="secondary"
                  className="absolute right-2 bottom-2"
                >
                  {videos.length} videos
                </Badge>
              )}
            </div>
            <CardTitle>
              <h1>Watch later</h1>
            </CardTitle>
            <CardDescription>
              Your private collection of saved videos.
            </CardDescription>
          </CardHeader>
          {cover && (
            <CardContent className="flex flex-wrap gap-2">
              <Button
                nativeButton={false}
                render={<Link href={buildWatchHref({ id: cover.id })} />}
              >
                <Play data-icon="inline-start" /> Play
              </Button>
              <Button
                variant="outline"
                disabled={videos.length < 2}
                onClick={() => {
                  const selected =
                    videos[Math.floor(Math.random() * videos.length)]
                  if (selected)
                    router.push(buildWatchHref({ id: selected.video.id }))
                }}
              >
                <Shuffle data-icon="inline-start" /> Shuffle
              </Button>
            </CardContent>
          )}
          <CardFooter className="flex-col items-start gap-2">
            <Button
              variant="ghost"
              className="w-full justify-start"
              nativeButton={false}
              render={<Link href="/playlist?list=like" />}
            >
              <ThumbsUp data-icon="inline-start" /> Liked videos
            </Button>
            <Button
              variant="ghost"
              className="w-full justify-start"
              nativeButton={false}
              render={<Link href="/feed/playlists" />}
            >
              <ListVideo data-icon="inline-start" /> Playlists
            </Button>
          </CardFooter>
        </Card>
      </aside>
      <section
        className="flex min-w-0 flex-col gap-3 lg:col-span-2"
        aria-label="Saved videos"
      >
        {auth.loading || (auth.authenticated && saved.isPending) ? (
          <Spinner variant="infinite" aria-label="Loading saved videos" />
        ) : !auth.authenticated || saved.isError || videos.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Clock />
              </EmptyMedia>
              <EmptyTitle>
                {!auth.authenticated
                  ? "Sign in to see saved videos"
                  : saved.isError
                    ? "Unable to load saved videos"
                    : "No saved videos yet"}
              </EmptyTitle>
            </EmptyHeader>
            {!auth.authenticated ? (
              <EmptyContent>
                <Button onClick={() => auth.login("/playlist?list=save")}>
                  Sign in
                </Button>
              </EmptyContent>
            ) : saved.isError ? (
              <EmptyContent>
                <Button variant="outline" onClick={() => void saved.refetch()}>
                  Retry
                </Button>
              </EmptyContent>
            ) : null}
          </Empty>
        ) : (
          videos.map(({ video, channel }) => (
            <VideoPlaceHolder
              key={video.id}
              layout="side"
              metadataPosition="right"
              thumbnailClassName="w-2/5 max-w-72"
              showChannelAvatar={false}
              showActions={false}
              video={{
                id: video.id,
                title: video.title,
                thumbnail:
                  video.thumbnailUrl ?? createArtworkFallbackUrl(video.id),
                duration: formatVideoDuration(video.duration),
                publishedAt: formatRelativeDate(video.publishedAt),
                views: video.views,
              }}
              channel={{
                id: channel.id,
                name: channel.name,
                handle: channel.handle,
              }}
            />
          ))
        )}
      </section>
    </div>
  )
}
