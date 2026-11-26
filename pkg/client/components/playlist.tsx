"use client"

import React from "react"
import Image from "next/image"
import Link from "next/link"
import abstrAvatar from "@/assets/logo/abstr.jpeg"
import { cn } from "@gorth/primitive/cores/cn"
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@gorth/primitive/custom/avatar"
import { Badge } from "@gorth/primitive/custom/badge"
import { Button } from "@gorth/primitive/custom/button"
import {
  Copy,
  ListPlus,
  ExternalLink,
  Globe,
  ListVideo,
  Lock,
  MoreVertical,
  Pencil,
  Play,
  Plus,
  Trash2,
} from "@gorth/primitive/cores/lucide"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@gorth/primitive/custom/dropdown"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@gorth/primitive/default/tooltip"

export type PlaylistVisibility = "Private" | "Unlisted" | "Public"

export interface PlaylistVideo {
  id: string
  title: string
  channel: string
  duration: string
  thumbnail: string
  meta?: string
}

export interface PlaylistCardData {
  id: string
  title: string
  description?: string
  count: number
  visibility?: PlaylistVisibility
  updatedAt?: string
  thumbnails?: string[]
  icon?: React.ElementType
  channel?: {
    name: string
    handle?: string
    avatar?: string
  }
  videos?: PlaylistVideo[]
}

export interface PlaylistCardProps extends Omit<
  React.ComponentProps<"article">,
  "title"
> {
  playlist: PlaylistCardData
  showActions?: boolean
}

function VisibilityIcon({
  visibility,
  className,
}: {
  visibility: PlaylistVisibility
  className?: string
}) {
  if (visibility === "Private") {
    return <Lock className={cn("size-3.5", className)} />
  }

  if (visibility === "Public") {
    return <Globe className={cn("size-3.5", className)} />
  }

  return <ListVideo className={cn("size-3.5", className)} />
}

export function PlaylistCard({
  playlist,
  showActions = true,
  className,
  ...props
}: PlaylistCardProps) {
  const {
    id,
    title,
    count,
    visibility = "Public",
    updatedAt,
    thumbnails = [],
    icon: Icon = ListVideo,
    channel = {
      name: "Gorth",
      handle: "gorth",
      avatar: abstrAvatar.src,
    },
    videos = [],
  } = playlist

  const cover = thumbnails[0] ?? "/logo/icon.png"
  const firstVideoId = videos[0]?.id ?? "1001"
  const playHref = `/watch?id=${firstVideoId}&list=${id}`
  const playlistHref = `/playlist?list=${id}`

  function copyPlaylistLink() {
    void navigator.clipboard.writeText(
      new URL(playlistHref, window.location.origin).toString()
    )
  }

  return (
    <article
      className={cn(
        "group/playlist flex w-full flex-col gap-3 overflow-hidden rounded-lg text-left transition-colors hover:bg-primary/10",
        className
      )}
      {...props}
    >
      <div className="aspect-video w-full">
        <Link
          href={playHref}
          className="relative block aspect-video size-full overflow-hidden rounded-lg bg-muted/50 ring-1 ring-black/5"
        >
          <Image
            src={cover}
            alt={title}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 33vw"
            priority={false}
          />

          <div className="absolute inset-0 bg-linear-to-t from-black/55 via-black/10 to-transparent opacity-80" />

          <div className="absolute inset-x-0 bottom-0 flex items-end justify-end gap-2 p-2">
            <Badge
              variant="secondary"
              // className="gap-1 border-0 bg-black/80 text-[10px] text-white"
            >
              <Icon className="size-3.5" />
              {count} videos
            </Badge>
            <Badge>
              <VisibilityIcon visibility={visibility} className="size-3" />
              {visibility}
            </Badge>
          </div>

          <div className="absolute inset-0 flex items-center justify-center bg-black/35 opacity-0 transition-opacity duration-300 group-hover/playlist:opacity-100">
            <span className="flex size-11 items-center justify-center rounded-full bg-background text-foreground shadow-sm">
              <Play className="size-5 fill-current pl-0.5" />
            </span>
          </div>
        </Link>
      </div>

      <div className="flex items-start gap-2 pb-3">
        <Link
          href={`/channel/${channel.handle ?? "gorth"}`}
          className="shrink-0 transition-opacity hover:opacity-80"
          aria-label={channel.name}
        >
          <Avatar>
            <AvatarImage
              src={channel.avatar ?? abstrAvatar.src}
              alt={channel.name}
            />
            <AvatarFallback>
              {channel.name.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
        </Link>

        <div className="grid min-w-0 flex-1 text-left leading-tight">
          <Tooltip>
            <TooltipTrigger
              render={<Link href={playHref} className="inline-block" />}
            >
              <h3 className="line-clamp-1 font-semibold leading-snug text-foreground">
                {title}
              </h3>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="max-w-xs">
              <p>{title}</p>
            </TooltipContent>
          </Tooltip>

          <Link
            href={`/channel/${channel.handle ?? "gorth"}`}
            className="truncate text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            {channel.name}
          </Link>

          {updatedAt ? (
            <span className="truncate text-xs text-muted-foreground">
              Updated {updatedAt}
            </span>
          ) : null}
        </div>

        {showActions ? (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  className="shrink-0 self-start"
                  aria-label="Playlist options"
                />
              }
            >
              <MoreVertical className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-52">
              <DropdownMenuItem className="whitespace-nowrap">
                <ListPlus className="size-4" />
                Add all to queue
              </DropdownMenuItem>
              <DropdownMenuItem className="whitespace-nowrap">
                <Plus className="size-4" />
                Add videos
              </DropdownMenuItem>
              <DropdownMenuItem className="whitespace-nowrap">
                <Pencil className="size-4" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem onClick={copyPlaylistLink}>
                <Copy className="size-4" />
                Copy link
              </DropdownMenuItem>
              <DropdownMenuItem render={<Link href={playlistHref} />}>
                <ExternalLink className="size-4" />
                View all
              </DropdownMenuItem>
              <DropdownMenuItem
                variant="destructive"
                className="whitespace-nowrap"
              >
                <Trash2 className="size-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>
    </article>
  )
}

export function PlaylistVideoRow({
  video,
  index,
  playlistId,
  isActive = false,
}: {
  video: PlaylistVideo
  index: number
  playlistId: string
  isActive?: boolean
}) {
  return (
    <Link
      href={`/watch?id=${video.id}&list=${playlistId}`}
      className={cn(
        "grid grid-cols-[1.5rem_96px_minmax(0,1fr)] gap-3 rounded-lg p-2 transition-colors hover:bg-muted/60",
        isActive && "bg-muted/40"
      )}
    >
      <span className="pt-7 text-center text-xs text-muted-foreground">
        {index + 1}
      </span>

      <span className="relative aspect-video overflow-hidden rounded-md bg-muted">
        <Image
          src={video.thumbnail}
          alt={video.title}
          fill
          className="object-cover"
          sizes="96px"
        />
        <Badge className="absolute bottom-1 right-1 text-[10px]">
          {video.duration}
        </Badge>
      </span>

      <span className="min-w-0">
        <span className="line-clamp-2 text-sm font-medium leading-snug">
          {video.title}
        </span>
        <span className="mt-1 block truncate text-xs text-muted-foreground">
          {video.channel}
          {video.meta ? ` • ${video.meta}` : ""}
        </span>
      </span>
    </Link>
  )
}
