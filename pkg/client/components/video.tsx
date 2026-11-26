"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@gorth/primitive/custom/avatar"
import { Badge } from "@gorth/primitive/custom/badge"
import { Button } from "@gorth/primitive/custom/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@gorth/primitive/custom/dropdown"
import {
  Clock,
  ListPlus,
  ListVideo,
  MoreVertical,
  Share2,
} from "@gorth/primitive/cores/lucide"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@gorth/primitive/default/tooltip"
import { cn } from "@gorth/primitive/cores/cn"
import type {
  Channel,
  MetadataPosition,
  Video,
  VideoOrientation,
  VideoProps,
} from "@/utils/interface"
import { formatCompactNumber } from "@/utils/formatter"
import {
  createArtworkFallbackUrl,
  resolveArtworkUrl,
} from "@/utils/artwork"

interface VideoDetailProps {
  channel: Channel
  video: Video
  showChannelAvatar?: boolean
  showChannel?: boolean
  showMetadata?: boolean
  showActions?: boolean
  href?: string
}

interface VideoAvatarProps {
  channel: Channel
  className?: string
}

interface ChannelIdentityProps {
  channel: Channel
  className?: string
  avatarClassName?: string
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
    playbackId: video?.playbackId,
    thumbnail:
      video?.thumbnail ||
      createArtworkFallbackUrl(video?.id || video?.title || "video"),
    title: video?.title || "7 Ways to Create Highly Engaging Video Thumbnails",
    duration: video?.duration ?? (video ? undefined : "12:48"),
    publishedAt: video?.publishedAt ?? (video ? undefined : "2 hours ago"),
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
      {showChannel && showChannelAvatar ? (
        <VideoAvatar channel={channel} />
      ) : null}
      <div className="grid min-w-0 flex-1 text-left leading-tight">
        <Tooltip>
          <TooltipTrigger
            render={
              <Link
                href={href ?? `/watch?id=${video.id || ""}`}
                className="inline-block min-w-0"
              />
            }
          >
            <h3 className="line-clamp-1 leading-snug font-semibold text-foreground">
              {video.title}
            </h3>
          </TooltipTrigger>
          <TooltipContent side="bottom" align="start">
            <p>{video.title}</p>
          </TooltipContent>
        </Tooltip>
        {showChannel ? (
          <Link
            href={`/channel/${channelHandle}`}
            className="truncate text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            {channel.name}
          </Link>
        ) : null}
        {showMetadata ? (
          <span
            className="truncate text-xs text-muted-foreground"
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
        <DropdownMenuItem className="whitespace-nowrap">
          <ListPlus className="size-4" />
          Add to queue
        </DropdownMenuItem>
        <DropdownMenuItem className="whitespace-nowrap">
          <Clock className="size-4" />
          Save to Watch later
        </DropdownMenuItem>
        <DropdownMenuItem className="whitespace-nowrap">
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

export function VideoAvatar({ channel, className }: VideoAvatarProps) {
  const channelName = channel.name || "Channel"

  return (
    <Link
      href={`/channel/${channel.handle || ""}`}
      className="shrink-0 transition-opacity hover:opacity-80"
      aria-label={channelName}
    >
      <Avatar className={className}>
        {channel.avatar ? (
          <AvatarImage src={channel.avatar} alt={channelName} />
        ) : (
          <AvatarFallback>
            {channelName.slice(0, 2).toUpperCase()}
          </AvatarFallback>
        )}
      </Avatar>
    </Link>
  )
}

export function ChannelIdentity({
  channel,
  className,
  avatarClassName,
}: ChannelIdentityProps) {
  const channelName = channel.name || "Channel"
  const channelHandle = channel.handle || "channel"

  return (
    <div className={cn("flex min-w-0 items-center gap-3", className)}>
      <VideoAvatar
        channel={{
          ...channel,
          name: channelName,
          handle: channelHandle,
        }}
        className={avatarClassName}
      />
      <div className="flex min-w-0 flex-col text-left leading-tight">
        <Link
          href={`/channel/${channelHandle}`}
          className="truncate text-sm font-medium text-foreground hover:text-foreground"
        >
          {channelName}
        </Link>
        <span className="truncate text-xs text-muted-foreground">
          @{channelHandle}
        </span>
      </div>
    </div>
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
    video.thumbnail ||
      (video.playbackId
        ? "https://image.mux.com/" + video.playbackId + "/thumbnail.jpg?time=0"
        : null),
    video.id || video.title || "video"
  )
  const preview = video.playbackId
    ? "https://image.mux.com/" +
      video.playbackId +
      "/animated.gif?start=0&end=5&fps=10"
    : null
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
            thumbnailSource.startsWith("/media/remote?")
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
