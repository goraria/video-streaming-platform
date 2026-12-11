"use client"

import Image from "next/image"
import Link from "next/link"
import { ListVideo, Play } from "@gorth-com/primitive/cores/lucide"
import { Badge } from "@gorth-com/primitive/custom/badge"
import { Button } from "@gorth-com/primitive/custom/button"
import {
  Card,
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
import { VideoPlaceHolder } from "@/components/video"
import { LoadingScreen } from "@/features/shared/loading"
import { useVideoCollection } from "@/queries/collections"
import { resolveArtworkUrl } from "@/utils/artwork"
import { formatRelativeDate, formatVideoDuration } from "@/utils/formatter"
import { buildWatchHref, isUuid } from "@/utils/watch"

export function VideoCollection({
  kind,
  id,
}: {
  kind: "series" | "playlist"
  id: string
}) {
  const query = useVideoCollection(kind, id)
  if (!isUuid(id))
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>Collection unavailable</EmptyTitle>
        </EmptyHeader>
      </Empty>
    )
  if (query.isPending) return <LoadingScreen />
  if (!query.data)
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>Collection unavailable</EmptyTitle>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="outline" onClick={() => void query.refetch()}>
            Retry
          </Button>
        </EmptyContent>
      </Empty>
    )

  const { series, playlist, data: entries } = query.data
  const title = series?.title ?? playlist?.name
  const description = series?.description ?? playlist?.description
  const firstVideo = entries[0]?.video
  const artwork = series?.poster_url ?? firstVideo?.thumbnailUrl
  const watchHref = (videoId: string) =>
    buildWatchHref(
      kind === "series" ? { id: videoId, serie: id } : { id: videoId, list: id }
    )

  return (
    <div className="grid items-start gap-6 lg:grid-cols-3">
      <aside className="lg:sticky lg:top-20">
        <Card>
          <CardHeader className="flex flex-col gap-3">
            <div className="relative grid aspect-video place-items-center overflow-hidden rounded-lg bg-muted">
              {artwork ? (
                <Image
                  src={resolveArtworkUrl(artwork, id)}
                  alt=""
                  fill
                  unoptimized
                  sizes="(min-width: 1024px) 33vw, 100vw"
                  className="object-cover"
                />
              ) : (
                <ListVideo
                  className="size-10 text-muted-foreground"
                  aria-hidden="true"
                />
              )}
              <Badge variant="secondary" className="absolute right-2 bottom-2">
                {entries.length} {kind === "series" ? "episodes" : "videos"}
              </Badge>
            </div>
            <CardTitle>
              <h1 className="text-xl">{title}</h1>
            </CardTitle>
            {description && <CardDescription>{description}</CardDescription>}
          </CardHeader>
          <CardFooter className="flex flex-wrap gap-2">
            {firstVideo && (
              <Button
                nativeButton={false}
                render={<Link href={watchHref(firstVideo.id)} />}
              >
                <Play data-icon="inline-start" />{" "}
                {kind === "series" ? "Start watching" : "Play"}
              </Button>
            )}
            <Button
              variant="outline"
              nativeButton={false}
              render={
                <Link
                  href={
                    kind === "series" ? `/info?serie=${id}` : "/feed/playlists"
                  }
                />
              }
            >
              {kind === "series" ? "Series details" : "Playlists"}
            </Button>
          </CardFooter>
        </Card>
      </aside>

      <section
        className="flex min-w-0 flex-col gap-3 lg:col-span-2"
        aria-label={kind === "series" ? "Episodes" : "Videos"}
      >
        {entries.length === 0 && (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <ListVideo />
              </EmptyMedia>
              <EmptyTitle>
                {kind === "series"
                  ? "No episodes available"
                  : "No videos available"}
              </EmptyTitle>
            </EmptyHeader>
          </Empty>
        )}
        {entries.map(({ video, channel, season, number }) => (
          <VideoPlaceHolder
            key={video.id}
            layout="side"
            metadataPosition="right"
            showChannelAvatar={false}
            showActions={false}
            thumbnailClassName="w-2/5 max-w-72"
            href={watchHref(video.id)}
            badge={
              season !== undefined && number !== undefined
                ? `S${season} E${number}`
                : undefined
            }
            video={{
              id: video.id,
              title: video.title,
              thumbnail: video.thumbnailUrl ?? "",
              duration: formatVideoDuration(video.duration),
              views: video.views,
              publishedAt: formatRelativeDate(video.publishedAt),
            }}
            channel={{ ...channel, avatar: channel.avatarUrl ?? undefined }}
          />
        ))}
      </section>
    </div>
  )
}
