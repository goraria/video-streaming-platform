"use client"

import { Button } from "@gorth-com/primitive/custom/button"
import {
  Empty,
  EmptyContent,
  EmptyHeader,
  EmptyTitle,
} from "@gorth-com/primitive/default/empty"
import { LoadingScreen } from "@/features/shared/loading"
import { InfoPage } from "@/features/info"
import { useMovieInfo, useVideoCollection } from "@/queries/collections"
import type { TitleDetail } from "@/utils/video-types"

function Unavailable({ retry }: { retry: () => void }) {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyTitle>Title unavailable</EmptyTitle>
      </EmptyHeader>
      <EmptyContent>
        <Button variant="outline" onClick={retry}>
          Retry
        </Button>
      </EmptyContent>
    </Empty>
  )
}

export function MovieInfo({ id }: { id: string }) {
  const query = useMovieInfo(id)
  if (query.isPending) return <LoadingScreen />
  if (!query.data) return <Unavailable retry={() => void query.refetch()} />
  const { video, channel, movie } = query.data

  return (
    <InfoPage
      key={id}
      detail={{
        kind: "movie",
        id: video.id,
        videoId: video.id,
        title: video.title,
        originalTitle: video.originalTitle,
        description: video.description,
        tagline: movie?.tagline ?? null,
        posterUrl: video.thumbnailUrl,
        backdropUrl: video.thumbnailUrl,
        ageRating: video.ageRating,
        languageCode: video.languageCode,
        duration: video.duration,
        releaseDate: movie?.release_date ?? video.publishedAt,
        countryCode: movie?.country_code ?? null,
        isPremium: video.isPremium,
        isFeatured: false,
        metadata: {},
        categories: movie?.categories ?? [],
        tags: movie?.tags ?? [],
        channel,
      }}
    />
  )
}

export function SeriesInfo({ id }: { id: string }) {
  const query = useVideoCollection("series", id)
  if (query.isPending) return <LoadingScreen />
  const series = query.data?.series
  if (!series || !query.data)
    return <Unavailable retry={() => void query.refetch()} />

  const seasons = new Map<string, NonNullable<TitleDetail["seasons"]>[number]>()
  for (const entry of query.data.data) {
    if (
      !entry.season_id ||
      entry.season === undefined ||
      entry.number === undefined
    )
      continue
    let season = seasons.get(entry.season_id)
    if (!season) {
      season = {
        id: entry.season_id,
        number: entry.season,
        title: entry.season_title ?? "",
        episodes: [],
      }
      seasons.set(entry.season_id, season)
    }
    season.episodes.push({
      id: entry.video.id,
      number: entry.number,
      title: entry.video.title,
      description: entry.video.description ?? "",
      duration: entry.video.duration,
      thumbnailUrl: entry.video.thumbnailUrl,
    })
  }

  const first = query.data.data[0]?.video
  return (
    <InfoPage
      key={id}
      detail={{
        kind: "series",
        id,
        videoId: first?.id ?? null,
        title: series.title,
        originalTitle: series.original_title,
        description: series.description,
        tagline: null,
        posterUrl: series.poster_url ?? first?.thumbnailUrl ?? null,
        backdropUrl: series.backdrop_url,
        ageRating: series.age_rating,
        languageCode: series.original_language,
        duration: 0,
        releaseDate: series.release_date ?? series.published_at,
        countryCode: null,
        isPremium: series.is_premium,
        isFeatured: series.is_featured,
        metadata: {},
        categories: series.categories,
        tags: [],
        seasons: [...seasons.values()],
        channel: {
          id: series.channel_id,
          name: series.channel_name,
          handle: series.handle,
          avatarUrl: series.avatar_url,
        },
      }}
    />
  )
}
