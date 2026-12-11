import Image from "next/image"
import Link from "next/link"
import { CirclePlay } from "@gorth-com/primitive/cores/lucide"
import { Badge } from "@gorth-com/primitive/custom/badge"
import { cn } from "@gorth-com/primitive/cores/cn"

import { formatMediaLength } from "@/utils/formatter"
import type { CatalogCardItem } from "@/utils/video-types"

export type MediaCardOrientation = "horizontal" | "vertical"

export interface MediaCardProps {
  item: CatalogCardItem
  orientation?: MediaCardOrientation
}

export function MediaCard({
  item,
  orientation = "horizontal",
}: MediaCardProps) {
  const vertical = orientation === "vertical"

  return (
    <Link
      href={`/watch?id=${item.video.id}`}
      className="group/card block min-w-0"
    >
      <div
        className={cn(
          "relative overflow-hidden rounded-xl bg-muted",
          vertical ? "aspect-9/16" : "aspect-video"
        )}
      >
        <Image
          src={item.video.thumbnail}
          unoptimized={item.video.thumbnail.startsWith("https://")}
          alt={item.video.title}
          fill
          className="object-cover transition duration-500 group-hover/card:scale-105"
          sizes="(max-width: 640px) 86vw, (max-width: 1280px) 48vw, (max-width: 1536px) 32vw, 20vw"
        />
        <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/10 to-transparent opacity-80 transition-opacity group-hover/card:opacity-100" />
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3 text-white">
          <Badge
            variant="secondary"
            className="border-0 bg-black/55 text-white"
          >
            {item.category}
          </Badge>
          <Badge>{formatMediaLength(item)}</Badge>
        </div>
        <CirclePlay className="absolute left-1/2 top-1/2 size-10 -translate-x-1/2 -translate-y-1/2 text-white opacity-0 drop-shadow-lg transition-opacity group-hover/card:opacity-100" />
      </div>
      <div className="mt-3 min-w-0">
        <h3 className="truncate font-semibold transition-colors group-hover/card:text-primary">
          {item.video.title}
        </h3>
        <p className="mt-1 truncate text-sm text-muted-foreground">
          {item.year || ""}
          {item.rating > 0 ? ` · ${item.rating.toFixed(1)} rating` : ""} ·{" "}
          {item.channel.name}
        </p>
      </div>
    </Link>
  )
}

export function MediaHorizontal({ item }: Pick<MediaCardProps, "item">) {
  return <MediaCard item={item} orientation="horizontal" />
}

export function MediaVertical({ item }: Pick<MediaCardProps, "item">) {
  return <MediaCard item={item} orientation="vertical" />
}
