import {
  MediaHorizontal,
  MediaVertical,
  type MediaCardOrientation,
} from "@/components/element/media-card"
import { HorizontalCarousel } from "@/components/element/horizontal-carousel"
import type { CatalogCardItem, VideoCategory } from "@/utils/video-types"

export interface MediaCarouselProps {
  id: string
  title: string
  description?: string
  videos: CatalogCardItem[]
  orientation?: MediaCardOrientation
  category?: VideoCategory
}

export function MediaCarousel({
  id,
  title,
  description,
  videos,
  orientation = "horizontal",
  category,
}: MediaCarouselProps) {
  if (!videos.length) return null

  return (
    <HorizontalCarousel
      id={id}
      title={title}
      description={description}
      items={videos}
      getKey={(item) => `${id}-${item.video.id}`}
      viewAllHref={
        category ? `/feed/video?category=${category}` : "/feed/video"
      }
      renderItem={(item) =>
        orientation === "vertical" ? (
          <MediaVertical item={item} />
        ) : (
          <MediaHorizontal item={item} />
        )
      }
    />
  )
}
