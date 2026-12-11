"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"

import { NavIdentity } from "@gorth-com/primitive/dashboard/nav-user"
import { Badge } from "@gorth-com/primitive/custom/badge"
import { Button } from "@gorth-com/primitive/custom/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@gorth-com/primitive/custom/dropdown"
import {
  Clock,
  ListVideo,
  MoreVertical,
  Share2,
} from "@gorth-com/primitive/cores/lucide"
import { cn } from "@gorth-com/primitive/cores/cn"
import { useQueryClient } from "@gorth-com/primitive/cores/tanstack/query"
import type { Channel, MetadataPosition } from "@/modules/utils/interface"
import type { Video, VideoOrientation, VideoProps } from "@/utils/interface"
import { formatCompactNumber } from "@/utils/formatter"
import { createArtworkFallbackUrl, resolveArtworkUrl } from "@/utils/artwork"
import { useAuth } from "@/hooks/use-auth"
import { fetcher } from "@/utils/fetcher"
import { gorboxRequest } from "@/queries/gorbox"
import { savedVideosQueryKey } from "@/queries/saved-videos"

interface VideoDetailProps {
  channel: Channel
  video: Video
  showChannelAvatar?: boolean
  showChannel?: boolean
  showMetadata?: boolean
  showActions?: boolean
  href?: string
}

interface VideoThumbnailProps {
  video: Video
  orientation?: VideoOrientation
  className?: string
  href?: string
  badge?: string
  loading?: "eager" | "lazy"
}

export function VideoPlaceHolder({
  video,
  channel,
  layout = "below",
  size = "md",
  orientation = "horizontal",
  metadataPosition,
  className,
  contentClassName,
  thumbnailClassName,
  thumbnailLoading = "lazy",
  showChannelAvatar = true,
  showChannel = true,
  showMetadata = true,
  showActions = true,
  showDescription = false,
  href,
  badge,
  ...props
}: VideoProps) {
  const resolvedVideo: Video = {
    id: video?.id,
    thumbnail:
      video?.thumbnail ||
      createArtworkFallbackUrl(video?.id || video?.title || "video"),
    title: video?.title || "Untitled video",
    duration: video?.duration ?? undefined,
    publishedAt: video?.publishedAt ?? undefined,
    description: video?.description,
    views: video?.views,
  }
  const resolvedChannel: Channel = {
    ...channel,
    name: channel?.name || "Gorth Studio",
    handle: channel?.handle || "gorth-studio",
  }
  const position: MetadataPosition =
    metadataPosition || (layout === "side" ? "right" : "below")
  const isOverlay = layout === "overlay"
  const isHorizontal = position === "left" || position === "right"

  return (
    <article
      className={cn(
        "group/video flex w-full gap-3 overflow-hidden rounded-lg text-left transition-colors hover:bg-primary/10",
        isHorizontal ? "flex-row" : "flex-col",
        position === "left" && "flex-row-reverse",
        position === "top" && "flex-col-reverse",
        className
      )}
      {...props}
    >
      <VideoThumbnail
        video={resolvedVideo}
        orientation={orientation}
        href={href}
        badge={badge}
        loading={thumbnailLoading}
        className={cn(
          isHorizontal && "w-48 shrink-0 sm:w-56 lg:w-64",
          thumbnailClassName
        )}
      />
      {!isOverlay && (
        <div
          className={cn(
            "min-w-0 flex-1",
            position === "below" && "pb-3",
            position === "top" && "px-3 pt-3",
            position === "right" && "py-3 pr-3",
            position === "left" && "py-3 pl-3",
            size === "sm" && "text-xs",
            size === "lg" && "text-sm",
            contentClassName
          )}
        >
          <VideoDetail
            channel={resolvedChannel}
            video={resolvedVideo}
            showChannelAvatar={showChannelAvatar}
            showChannel={showChannel}
            showMetadata={showMetadata}
            showActions={showActions}
            href={href}
          />
          {showDescription && resolvedVideo.description ? (
            <p className="mt-2 line-clamp-2 text-muted-foreground">
              {resolvedVideo.description}
            </p>
          ) : null}
        </div>
      )}
    </article>
  )
}

export function VideoDetail({
  channel,
  video,
  showChannelAvatar = true,
  showChannel = true,
  showMetadata = true,
  showActions = true,
  href,
}: VideoDetailProps) {
  const channelHandle = channel.handle || ""

  return (
    <div className="flex items-start gap-2">
      <div className="min-w-0 flex-1">
        <NavIdentity
          user={{ name: video.title, avatar: channel.avatar }}
          showAvatar={showChannel && showChannelAvatar}
          description={showChannel ? channel.name : null}
          url={showChannel ? `/channel/${channelHandle}` : undefined}
          href={href ?? `/watch?id=${video.id || ""}`}
          hover
        />
        {showMetadata ? (
          <span
            className={cn(
              "block truncate text-xs text-muted-foreground",
              showChannel && showChannelAvatar && "pl-11"
            )}
            suppressHydrationWarning
          >
            {formatCompactNumber(video.views)} views • {video.publishedAt}
          </span>
        ) : null}
      </div>
      {showActions ? <VideoActions video={video} href={href} /> : null}
    </div>
  )
}

export function VideoActions({ video, href }: { video: Video; href?: string }) {
  const auth = useAuth()
  const queryClient = useQueryClient()
  async function saveLater() {
    if (!auth.authenticated) {
      auth.login("/watch?id=" + video.id)
      return
    }
    try {
      await fetcher({
        url: "/external/resource/bookmark/video",
        method: "PUT",
        query: { id: video.id, list: "bookmark" },
        body: {},
        toast: true,
      })
      await queryClient.invalidateQueries({ queryKey: savedVideosQueryKey })
    } catch {}
  }
  async function savePlaylist() {
    if (!auth.authenticated) {
      auth.login("/feed/playlists")
      return
    }
    const id = window.prompt(
      "Playlist ID (create a playlist in your library first)"
    )
    if (!id) return
    try {
      const list = await gorboxRequest<{ data: Array<{ video_id: string }> }>(
        "/playlist/" + encodeURIComponent(id)
      )
      await gorboxRequest("/playlist/" + encodeURIComponent(id), "PUT", {
        videoIds: [...new Set([...list.data.map((v) => v.video_id), video.id])],
      })
    } catch (e) {
      window.alert(e instanceof Error ? e.message : "Unable to save")
    }
  }
  const videoHref = href ?? `/watch?id=${video.id ?? ""}`

  async function shareVideo() {
    const url = new URL(videoHref, window.location.origin).toString()

    if (navigator.share) {
      await navigator.share({ title: video.title, url })
      return
    }

    await navigator.clipboard.writeText(url)
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="shrink-0 self-start"
            aria-label="Video options"
          />
        }
      >
        <MoreVertical className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-56">
        <DropdownMenuItem
          className="whitespace-nowrap"
          onClick={() => void saveLater()}
        >
          <Clock className="size-4" />
          Save to Watch later
        </DropdownMenuItem>
        <DropdownMenuItem
          className="whitespace-nowrap"
          onClick={() => void savePlaylist()}
        >
          <ListVideo className="size-4" />
          Save to playlist
        </DropdownMenuItem>
        <DropdownMenuItem className="whitespace-nowrap" onClick={shareVideo}>
          <Share2 className="size-4" />
          Share
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function VideoThumbnail({
  video,
  orientation = "horizontal",
  className,
  href,
  badge,
  loading = "lazy",
}: VideoThumbnailProps) {
  const vertical = orientation === "vertical"
  const thumbnail = resolveArtworkUrl(
    video.thumbnail,
    video.id || video.title || "video"
  )
  const preview: string | null = null
  const fallback = createArtworkFallbackUrl(video.id || video.title || "video")
  const [failedThumbnail, setFailedThumbnail] = useState<string | null>(null)
  const [failedPreview, setFailedPreview] = useState<string | null>(null)
  const thumbnailSource = failedThumbnail === thumbnail ? fallback : thumbnail
  const previewSource = preview && failedPreview !== preview ? preview : null

  return (
    <div
      className={cn(
        vertical ? "aspect-9/16" : "aspect-video",
        "w-full",
        className
      )}
    >
      <Link
        href={href ?? `/watch?id=${video.id || ""}`}
        className="relative block size-full overflow-hidden rounded-lg bg-muted/50 ring-1 ring-black/5"
      >
        <Image
          src={thumbnailSource}
          alt={video.title || "Video thumbnail"}
          fill
          loading={loading}
          className={cn(
            "object-cover transition-opacity duration-300",
            previewSource && "group-hover/video:opacity-0"
          )}
          sizes={
            vertical
              ? "(max-width: 640px) 100vw, (max-width: 1280px) 33vw, 20vw"
              : "(max-width: 768px) 100vw, 33vw"
          }
          unoptimized={
            thumbnailSource.startsWith("http") ||
            thumbnailSource.startsWith("/internal/catalog/video/")
          }
          onError={() => setFailedThumbnail(thumbnail)}
        />
        {previewSource && (
          <Image
            unoptimized
            src={previewSource}
            alt=""
            aria-hidden="true"
            fill
            className="object-cover opacity-0 transition-opacity duration-300 group-hover/video:opacity-100"
            sizes={
              vertical
                ? "(max-width: 640px) 100vw, (max-width: 1280px) 33vw, 20vw"
                : "(max-width: 768px) 100vw, 33vw"
            }
            onError={() => setFailedPreview(preview)}
          />
        )}
        <div className="absolute inset-0 bg-linear-to-t from-black/55 via-black/10 to-transparent opacity-80" />
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-end gap-2 p-2">
          {badge ? <Badge variant="secondary">{badge}</Badge> : null}
          {video.duration ? <Badge>{video.duration}</Badge> : null}
        </div>
      </Link>
    </div>
  )
}
