"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { CirclePlay, Info, Plus } from "@gorth-com/primitive/cores/lucide"
import { Badge } from "@gorth-com/primitive/custom/badge"
import { Button } from "@gorth-com/primitive/custom/button"
import {
  Carousel,
  type CarouselApi,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@gorth-com/primitive/default/carousel"
import { cn } from "@gorth-com/primitive/cores/cn"

import type { CatalogCardItem } from "@/utils/video-types"

export function HeroCarousel({ videos }: { videos: CatalogCardItem[] }) {
  const [api, setApi] = useState<CarouselApi>()
  const [current, setCurrent] = useState(0)

  useEffect(() => {
    if (!api) return

    const updateCurrent = () => setCurrent(api.selectedScrollSnap())
    const interval = window.setInterval(() => api.scrollNext(), 6_000)

    updateCurrent()
    api.on("select", updateCurrent)

    return () => {
      window.clearInterval(interval)
      api.off("select", updateCurrent)
    }
  }, [api])

  return (
    <section aria-label="Featured videos" className="relative">
      <Carousel
        setApi={setApi}
        opts={{ loop: true }}
        className="h-[384px] max-h-[384px] w-full overflow-hidden rounded-2xl bg-card"
      >
        <CarouselContent className="ml-0 h-[384px] max-h-[384px]">
          {videos.map((item) => (
            <CarouselItem
              key={item.video.id}
              className="h-[384px] max-h-[384px] overflow-hidden pl-0"
            >
              <div className="relative h-[384px] max-h-[384px] overflow-hidden">
                <Image
                  src={item.video.thumbnail}
                  unoptimized={item.video.thumbnail.startsWith("https://")}
                  alt={item.video.title}
                  fill
                  priority={item === videos[0]}
                  className="object-cover"
                  sizes="100vw"
                />
                <div className="absolute inset-0 bg-linear-to-r from-black via-black/70 to-black/10" />
                <div className="absolute inset-0 bg-linear-to-t from-black/90 via-transparent to-black/15" />

                <div className="relative z-10 flex h-full max-w-2xl flex-col gap-4 p-6 text-white sm:p-10 lg:p-16">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className="border-0 bg-primary text-primary-foreground">
                      Featured
                    </Badge>
                    <span className="text-sm">{item.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-sm">{item.year}</span>
                    {item.rating > 0 ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-sm">
                          {item.rating.toFixed(1)} / 5
                        </span>
                      </>
                    ) : null}
                  </div>
                  <div className="flex min-h-0 flex-1 flex-col justify-center gap-3">
                    <h1 className="line-clamp-2 max-w-xl text-3xl font-black tracking-tight sm:text-4xl lg:text-5xl">
                      {item.video.title}
                    </h1>
                    <p className="line-clamp-2 max-w-xl text-sm leading-6 text-white/75 sm:text-base">
                      {item.video.description}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <Button
                      nativeButton={false}
                      render={<Link href={`/watch?id=${item.video.id}`} />}
                    >
                      <CirclePlay className="size-4" />
                      Watch now
                    </Button>
                    <Button
                      nativeButton={false}
                      render={<Link href={`/watch?id=${item.video.id}`} />}
                      variant="secondary"
                      className="border-0 bg-white/15 text-white backdrop-blur hover:bg-white/25"
                    >
                      <Info className="size-4" />
                      Details
                    </Button>
                    <Button
                      nativeButton={false}
                      render={<Link href="/playlist" />}
                      size="icon"
                      variant="secondary"
                      className="border-0 bg-white/15 text-white backdrop-blur hover:bg-white/25"
                      aria-label="Add to playlist"
                    >
                      <Plus className="size-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious className="left-4 hidden border-0 bg-black/30 text-white hover:bg-black/50 sm:inline-flex" />
        <CarouselNext className="right-4 hidden border-0 bg-black/30 text-white hover:bg-black/50 sm:inline-flex" />
      </Carousel>

      <div className="absolute bottom-5 right-6 z-20 flex gap-2 lg:right-10">
        {videos.map((item, index) => (
          <button
            key={`indicator-${item.video.id}`}
            type="button"
            className={cn(
              "h-1.5 rounded-full bg-white/45 transition-all",
              current === index ? "w-8 bg-white" : "w-3 hover:bg-white/70"
            )}
            aria-label={`Show featured item ${index + 1}`}
            aria-current={current === index}
            onClick={() => api?.scrollTo(index)}
          />
        ))}
      </div>
    </section>
  )
}
