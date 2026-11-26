"use client"

import { useEffect, useMemo, useRef } from "react"
import Link from "next/link"
import { Button } from "@gorth-com/primitive/custom/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@gorth-com/primitive/default/card"
import { Filter, Search } from "@gorth-com/primitive/cores/lucide"
import { Spinner } from "@gorth-com/primitive/pattern/spinner"

import {
  useSearchInfiniteQuery,
  type SearchResult,
  type SearchResultType,
} from "@/queries/search"
import { formatRelativeDate, formatVideoDuration } from "@/utils/formatter"
import { VideoPlaceHolder } from "@/components/video"

const filters: Array<{ label: string; value: SearchResultType | "all" }> = [
  { label: "All", value: "all" },
  { label: "Videos", value: "video" },
  { label: "Shorts", value: "short" },
  { label: "Movies", value: "movie" },
  { label: "Series", value: "series" },
  { label: "Episodes", value: "episode" },
  { label: "Trailers", value: "trailer" },
]

function getResultHref(result: SearchResult) {
  return result.type === "series"
    ? `/collection/series/${result.id}`
    : `/watch?id=${result.id}`
}

function buildSearchHref(query: string, type: SearchResultType | "all") {
  const params = new URLSearchParams({ query })
  if (type !== "all") params.set("type", type)
  return `/search?${params.toString()}`
}

function SearchResultItem({ result }: { result: SearchResult }) {
  const href = getResultHref(result)

  return (
    <div className="border-b pb-3 last:border-b-0">
      <VideoPlaceHolder
        video={{
          id: result.id,
          thumbnail: result.thumbnailUrl ?? "",
          title: result.title,
          duration:
            result.type !== "series" && result.duration > 0
              ? formatVideoDuration(result.duration)
              : undefined,
          publishedAt: formatRelativeDate(result.publishedAt),
        }}
        channel={{
          id: result.channel.id,
          name: result.channel.name,
          handle: result.channel.handle,
          avatar: result.channel.avatarUrl ?? undefined,
        }}
        href={href}
        badge={result.type}
        layout="side"
        metadataPosition="right"
        showChannelAvatar={false}
        thumbnailClassName="w-56 sm:w-64 lg:w-72"
      />
    </div>
  )
}

export function SearchPage({
  query,
  type,
}: {
  query: string
  type: SearchResultType | "all"
}) {
  const limit = 24
  const search = useSearchInfiniteQuery({ query, type, limit })
  const sentinelRef = useRef<HTMLDivElement>(null)
  const results = useMemo(
    () => search.data?.pages.flatMap((page) => page.data) ?? [],
    [search.data]
  )
  const total = search.data?.pages[0]?.pagination.total ?? 0

  useEffect(() => {
    const sentinel = sentinelRef.current
    if (!sentinel || !search.hasNextPage || search.isFetchingNextPage) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) void search.fetchNextPage()
      },
      { rootMargin: "240px 0px" }
    )

    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [search.fetchNextPage, search.hasNextPage, search.isFetchingNextPage])

  return (
    <div className="grid flex-1 gap-6 lg:grid-cols-3">
      <section className="min-w-0 lg:col-span-2">
        {search.isLoading ? (
          <div
            className="flex min-h-64 items-center justify-center"
            role="status"
            aria-label="Searching"
          >
            <Spinner size={32} variant="infinite" />
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {search.isError ? (
              <p className="py-6 text-center text-sm text-destructive">
                Search results could not be loaded.
              </p>
            ) : results.length ? (
              <div className="flex flex-col gap-3">
                {results.map((result) => (
                  <SearchResultItem
                    key={`${result.type}-${result.id}`}
                    result={result}
                  />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 py-8 text-center">
                <Search className="size-6 text-muted-foreground" />
                <p className="font-medium">No results found</p>
                <p className="text-sm text-muted-foreground">
                  Try another title, channel, tag, category, movie or series.
                </p>
              </div>
            )}

            {search.hasNextPage || search.isFetchingNextPage ? (
              <div
                ref={sentinelRef}
                className="flex min-h-16 items-center justify-center"
                aria-live="polite"
              >
                {search.isFetchingNextPage ? (
                  <Spinner size={32} variant="infinite" />
                ) : null}
              </div>
            ) : null}
          </div>
        )}
      </section>

      <aside className="lg:sticky lg:top-20 lg:col-span-1 lg:self-start">
        <Card className="gap-4 py-4">
          <CardHeader className="flex flex-col gap-1 px-4">
            <CardTitle className="text-lg font-semibold leading-tight">
              Search results
            </CardTitle>
            <CardDescription className="truncate">
              Results for &quot;{query || ""}&quot;
            </CardDescription>
            <CardDescription className="text-xs">
              Search information
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 p-4 border-y">
            <div className="grid grid-cols-2 gap-2 rounded-md bg-muted/50 p-3 text-sm">
              <span className="text-muted-foreground">Results</span>
              <strong className="text-right text-primary">{total}</strong>
              <span className="text-muted-foreground">Showing</span>
              <strong className="text-right text-primary">
                {results.length}
              </strong>
            </div>
          </CardContent>
          <CardFooter className="flex flex-col items-start gap-2 px-4">
            <div className="flex items-center gap-2 text-sm font-medium">
              <Filter className="size-4" />
              Filters
            </div>
            <div className="flex flex-wrap gap-2">
              {filters.map((filter) => (
                <Button
                  key={filter.value}
                  nativeButton={false}
                  render={<Link href={buildSearchHref(query, filter.value)} />}
                  size="sm"
                  variant={filter.value === type ? "default" : "outline"}
                >
                  {filter.label}
                </Button>
              ))}
            </div>
          </CardFooter>
        </Card>
      </aside>
    </div>
  )
}
