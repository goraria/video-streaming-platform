import type { Key, ReactNode } from "react"
import Link from "next/link"
import { ChevronRight } from "@gorth-com/primitive/cores/lucide"
import { Button } from "@gorth-com/primitive/custom/button"
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@gorth-com/primitive/default/carousel"

import { cn } from "@/utils/formatter"

export interface HorizontalCarouselProps<TItem> {
  id?: string
  title: string
  description?: string
  items: TItem[]
  getKey: (item: TItem, index: number) => Key
  renderItem: (item: TItem, index: number) => ReactNode
  viewAllHref?: string
  onViewAll?: () => void
  limit?: number
  itemClassName?: string
  className?: string
}

export function HorizontalCarousel<TItem>({
  id,
  title,
  description,
  items,
  getKey,
  renderItem,
  viewAllHref,
  onViewAll,
  limit = 12,
  itemClassName,
  className,
}: HorizontalCarouselProps<TItem>) {
  if (!items.length) return null

  const viewAllButton = (
    <Button
      nativeButton={!viewAllHref}
      render={viewAllHref ? <Link href={viewAllHref} /> : undefined}
      variant="ghost"
      className="h-9 shrink-0"
      onClick={onViewAll}
    >
      View all
      <ChevronRight className="size-4" />
    </Button>
  )

  return (
    <section id={id} className={cn("scroll-mt-24 space-y-4", className)}>
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
            {title}
          </h2>
          {description ? (
            <p className="mt-1 text-sm text-muted-foreground">{description}</p>
          ) : null}
        </div>
        {viewAllButton}
      </div>

      <Carousel opts={{ align: "start", dragFree: true }} className="w-full">
        <CarouselContent className="-ml-4">
          {items.slice(0, limit).map((item, index) => (
            <CarouselItem
              key={getKey(item, index)}
              className={cn(
                "basis-[86%] pl-4 sm:basis-[48%] lg:basis-[32%] xl:basis-[25%] 2xl:basis-[20%]",
                itemClassName
              )}
            >
              {renderItem(item, index)}
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious className="left-2 hidden border-0 bg-background/85 sm:inline-flex" />
        <CarouselNext className="right-2 hidden border-0 bg-background/85 sm:inline-flex" />
      </Carousel>
    </section>
  )
}
