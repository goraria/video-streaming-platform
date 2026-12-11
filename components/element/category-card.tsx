import Image from "next/image"
import Link from "next/link"
import { cn } from "@gorth-com/primitive/cores/cn"

import type { CatalogCardItem, VideoCategory } from "@/utils/video-types"

export interface CategoryCardProps {
  category: VideoCategory
  items: CatalogCardItem[]
  index: number
}

export function CategoryCard({ category, items, index }: CategoryCardProps) {
  return (
    <Link
      href={`/feed/video?category=${category}`}
      className="group/catalog relative aspect-[5/3] overflow-hidden rounded-xl bg-muted"
    >
      {items[0] ? (
        <Image
          src={items[0].video.thumbnail}
          unoptimized={items[0].video.thumbnail.startsWith("https://")}
          alt=""
          fill
          className="object-cover transition duration-500 group-hover/catalog:scale-105"
          sizes="(max-width: 768px) 50vw, 25vw"
        />
      ) : null}
      <div
        className={cn(
          "absolute inset-0 bg-linear-to-br from-black/25 to-black/85",
          index % 2 === 0 && "from-primary/55"
        )}
      />
      <div className="absolute inset-0 flex flex-col justify-end p-4 text-white">
        <h3 className="text-lg font-bold">{category}</h3>
        <p className="text-sm text-white/65">{items.length} titles</p>
      </div>
    </Link>
  )
}
