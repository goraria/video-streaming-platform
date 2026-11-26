"use client"

import { useMemo } from "react"

import { CategoryCard } from "@/components/element/category-card"
import { HeroCarousel } from "@/components/element/hero-carousel"
import { MediaCarousel } from "@/components/element/media-carousel"
import type { MockVideoItem, VideoCategory } from "@/utils/video-faker"

interface HomeProps {
  videos: MockVideoItem[]
}

export function Home({ videos }: HomeProps) {
  const featured = videos.filter((item) => item.featured).slice(0, 6)
  const byCategory = useMemo(
    () =>
      videos.reduce<Record<VideoCategory, MockVideoItem[]>>(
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
        } satisfies Record<VideoCategory, MockVideoItem[]>
      ),
    [videos]
  )

  const catalog = Object.entries(byCategory) as [
    VideoCategory,
    MockVideoItem[],
  ][]

  return (
    <div className="w-full space-y-12 pb-10">
      <HeroCarousel videos={featured} />

      <MediaCarousel
        id="trending"
        title="Trending now"
        description="The stories everyone is watching this week."
        videos={videos.slice(18, 48)}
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
          {catalog.map(([category, items], index) => (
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
