"use client"

import { useMemo } from "react"

import { CategoryCard } from "@/components/element/category-card"
import { HeroCarousel } from "@/components/element/hero-carousel"
import { MediaCarousel } from "@/components/element/media-carousel"
import type { CatalogCardItem, VideoCategory } from "@/utils/video-types"
import { useVideoFeedInfiniteQuery } from "@/queries/videos"
import { formatRelativeDate, formatVideoDuration } from "@/utils/formatter"
import { createArtworkFallbackUrl } from "@/utils/artwork"
import { Button } from "@gorth-com/primitive/custom/button"
import { Spinner } from "@gorth-com/primitive/pattern/spinner"

interface HomeProps {
  videos: CatalogCardItem[]
}

function HomeContent({ videos }: HomeProps) {
  const featured = videos.slice(0, 6)
  const byCategory = useMemo(
    () =>
      videos.reduce<Record<VideoCategory, CatalogCardItem[]>>(
        (result, item) => {
          result[item.category].push(item)
          return result
        },
        {
          Series: [],
          Movies: [],
          Videos: [],
          Shorts: [],
          Kids: [],
          Animation: [],
          Documentary: [],
          Music: [],
        } satisfies Record<VideoCategory, CatalogCardItem[]>
      ),
    [videos]
  )

  const catalog = Object.entries(byCategory) as [
    VideoCategory,
    CatalogCardItem[],
  ][]

  return (
    <div className="w-full space-y-12 pb-10">
      <HeroCarousel videos={featured} />

      <MediaCarousel
        id="trending"
        title="Latest releases"
        description="Recently published videos."
        videos={videos.slice(0, 24)}
      />
      <MediaCarousel
        id="series"
        title="Series"
        category="Series"
        videos={byCategory.Series}
      />
      <MediaCarousel
        id="movies"
        title="Movies"
        category="Movies"
        videos={byCategory.Movies}
      />
      <MediaCarousel
        id="videos"
        title="Videos"
        category="Videos"
        videos={byCategory.Videos}
      />
      <MediaCarousel
        id="shorts"
        title="Short videos"
        description="Quick stories made for every spare moment."
        category="Shorts"
        videos={byCategory.Shorts}
        orientation="vertical"
      />
      <MediaCarousel
        id="kids"
        title="Kids & family"
        category="Kids"
        videos={[...byCategory.Kids, ...byCategory.Animation]}
      />

      <section id="catalog" className="scroll-mt-24 space-y-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
            Browse the catalog
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Jump into a collection made for your mood.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {catalog
            .filter(([, items]) => items.length > 0)
            .map(([category, items], index) => (
              <CategoryCard
                key={category}
                category={category}
                items={items}
                index={index}
              />
            ))}
        </div>
      </section>
    </div>
  )
}

export function Home() {
  const feed = useVideoFeedInfiniteQuery({})
  const videos = useMemo(
    () =>
      Array.from(
        new Map(
          (feed.data?.pages.flatMap((page) => page.data) ?? []).map((item) => [
            item.video.id,
            item,
          ])
        ).values()
      ).map((item): CatalogCardItem => ({
        video: {
          id: item.video.id,
          title: item.video.title,
          thumbnail:
            item.video.thumbnailUrl ?? createArtworkFallbackUrl(item.video.id),
          duration: formatVideoDuration(item.video.duration),
          publishedAt: formatRelativeDate(item.video.publishedAt),
          description: "",
        },
        channel: {
          name: item.channel.name,
          handle: item.channel.handle,
          avatar: item.channel.avatarUrl ?? "",
        },
        category:
          item.video.type === "movie"
            ? "Movies"
            : item.video.type === "short"
              ? "Shorts"
              : "Videos",
        episodes: 0,
        rating: 0,
        year: item.video.publishedAt
          ? new Date(item.video.publishedAt).getFullYear()
          : 0,
        featured: false,
      })),
    [feed.data]
  )
  if (feed.isLoading)
    return (
      <div className="flex min-h-64 items-center justify-center">
        <Spinner variant="infinite" />
      </div>
    )
  if (feed.isError)
    return (
      <div role="alert" className="space-y-3 py-12">
        <p>Could not load the catalog.</p>
        <Button onClick={() => void feed.refetch()}>Retry</Button>
      </div>
    )
  if (!videos.length)
    return (
      <div className="space-y-2 py-12">
        <h1 className="text-2xl font-semibold">No published videos yet</h1>
        <p className="text-muted-foreground">
          Videos appear here after a Media upload has finished processing and
          been published.
        </p>
      </div>
    )
  return (
    <>
      <HomeContent videos={videos} />
      {feed.hasNextPage ? (
        <Button
          disabled={feed.isFetchingNextPage}
          onClick={() => void feed.fetchNextPage()}
        >
          Load more
        </Button>
      ) : null}
    </>
  )
}
