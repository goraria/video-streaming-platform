"use client"

import Image from "next/image"
import Link from "next/link"
import { useState } from "react"
import {
  CalendarDays,
  Clock3,
  Film,
  Globe2,
  Languages,
  Layers3,
  Play,
  Plus,
} from "@gorth-com/primitive/cores/lucide"
import { NavIdentity } from "@gorth-com/primitive/dashboard/nav-user"
import { Badge } from "@gorth-com/primitive/custom/badge"
import { Button } from "@gorth-com/primitive/custom/button"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@gorth-com/primitive/custom/tabs"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@gorth-com/primitive/default/card"
import {
  Select,
  SelectGroup,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@gorth-com/primitive/custom/select"
import { Switch } from "@gorth-com/primitive/default/switch"
import { VideoPlaceHolder } from "@/components/video"
import { VideoComments } from "@/features/watch/interactions"
import { useAuth } from "@/hooks/use-auth"
import {
  useMyVideoInteractionStateQuery,
  useVideoInteractionMutation,
} from "@/queries/resource-interactions"
import { resolveArtworkUrl } from "@/utils/artwork"
import { formatVideoDuration } from "@/utils/formatter"
import { buildWatchHref } from "@/utils/watch"
import type { TitleDetail } from "@/utils/video-types"

function InfoRow({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Film
  label: string
  value: string
}) {
  return (
    <div className="flex items-center justify-between gap-4 text-sm">
      <span className="flex items-center gap-2 text-muted-foreground">
        <Icon className="size-4" />
        {label}
      </span>
      <span className="text-right font-medium">{value}</span>
    </div>
  )
}

export function InfoPage({ detail }: { detail: TitleDetail }) {
  const [selectedSeasonId, setSelectedSeasonId] = useState(
    detail.seasons?.[0]?.id ?? ""
  )
  const [showEpisodeDetails, setShowEpisodeDetails] = useState(false)
  const [activeTab, setActiveTab] = useState("episodes")
  const auth = useAuth()
  const [saveVideo, save] = useVideoInteractionMutation()
  const interaction = useMyVideoInteractionStateQuery({
    resourceId: detail.videoId,
    resourceType: "video",
    enabled: auth.authenticated && detail.kind === "movie",
  })
  const saved = interaction.data?.saves.includes("bookmark") ?? false
  const poster = resolveArtworkUrl(detail.posterUrl, detail.id || detail.title)
  const backdrop = resolveArtworkUrl(
    detail.backdropUrl ?? detail.posterUrl,
    `${detail.id}-backdrop`
  )
  const year = detail.releaseDate?.slice(0, 4) ?? "Unknown"
  const watchHref = detail.videoId
    ? buildWatchHref({
        id: detail.videoId,
        ...(detail.kind === "series" ? { serie: detail.id } : {}),
      })
    : null
  const seasonCount = detail.seasons?.length ?? 0
  const episodeCount =
    detail.seasons?.reduce(
      (total, season) => total + season.episodes.length,
      0
    ) ?? 0
  const selectedSeason =
    detail.seasons?.find((season) => season.id === selectedSeasonId) ??
    detail.seasons?.[0]
  function saveMovie() {
    if (!detail.videoId) return
    if (!auth.authenticated) {
      auth.login(`/info?movie=${detail.id}`)
      return
    }
    void saveVideo({
      resourceId: detail.videoId,
      resourceType: "video",
      action: "bookmark",
      method: "PUT",
      body: {},
    })
      .unwrap()
      .catch(() => undefined)
  }

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <section className="relative min-h-96 overflow-hidden rounded-2xl bg-card">
        <Image
          src={backdrop}
          alt=""
          fill
          priority
          unoptimized
          className="object-cover"
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-linear-to-r from-background via-background/85 to-background/20" />
        <div className="absolute inset-0 bg-linear-to-t from-background via-transparent to-transparent" />

        <div className="relative z-10 p-6">
          <div className="grid min-h-84 w-full gap-6 md:grid-cols-[auto_minmax(0,1fr)]">
            <div className="relative hidden aspect-9/16 w-48 self-center overflow-hidden rounded-lg shadow-xl ring-1 ring-border md:block">
              <Image
                src={poster}
                alt={detail.title}
                fill
                unoptimized
                className="object-cover"
                sizes="192px"
              />
            </div>

            <div className="flex min-h-0 max-w-3xl flex-col gap-3">
              <div className="flex flex-wrap gap-2">
                {detail.isFeatured ? (
                  <Badge variant="default">Featured</Badge>
                ) : null}
                {detail.isPremium ? (
                  <Badge variant="label" intent="warning">Premium</Badge>
                ) : null}
                <Badge variant="secondary">
                  {detail.kind === "movie" ? "Movie" : "Series"}
                </Badge>
                {detail.ageRating ? (
                  <Badge variant="outline">{detail.ageRating}</Badge>
                ) : null}
              </div>

              <div className="flex min-h-0 flex-1 flex-col justify-center gap-3">
                <div>
                  <h1 className="line-clamp-2 text-3xl font-bold tracking-tight md:text-4xl">
                    {detail.title}
                  </h1>
                  {detail.originalTitle ? (
                    <p className="mt-1 line-clamp-1 text-base text-muted-foreground">
                      {detail.originalTitle}
                    </p>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-3 text-sm">
                  {detail.releaseDate && <span>{year}</span>}
                  {detail.kind === "movie" && detail.duration > 0 ? (
                    <span>{formatVideoDuration(detail.duration)}</span>
                  ) : null}
                  {detail.kind === "series" ? (
                    <span>
                      {seasonCount} seasons · {episodeCount} episodes
                    </span>
                  ) : null}
                </div>

                {detail.tagline ? (
                  <p className="line-clamp-1 text-sm font-medium italic">
                    {detail.tagline}
                  </p>
                ) : null}
                <p className="line-clamp-2 text-sm leading-6 text-muted-foreground">
                  {detail.description ??
                    "No introduction is available for this title."}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {watchHref ? (
                  <Button
                    nativeButton={false}
                    render={<Link href={watchHref} />}
                  >
                    <Play className="size-4 fill-current" />
                    {detail.kind === "movie" ? "Watch now" : "Start watching"}
                  </Button>
                ) : (
                  <Button disabled>
                    <Play className="size-4 fill-current" />
                    Unavailable
                  </Button>
                )}
                {detail.kind === "movie" && detail.videoId && (
                  <Button
                    variant="outline"
                    disabled={saved || save.isPending}
                    onClick={saveMovie}
                  >
                    <Plus data-icon="inline-start" />
                    {saved ? "Saved" : "Add to Watch later"}
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          {detail.kind === "series" && detail.seasons?.length ? (
            <Tabs
              value={activeTab}
              onValueChange={(value) => setActiveTab(value ?? "episodes")}
              className="flex flex-col gap-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <TabsList className="w-fit">
                  <TabsTrigger value="episodes">
                    Seasons and episodes
                  </TabsTrigger>
                  <TabsTrigger value="comments">Episode comments</TabsTrigger>
                </TabsList>

                <div className="flex flex-wrap items-center gap-4">
                  {activeTab === "episodes" && (
                    <Switch
                      checked={showEpisodeDetails}
                      onCheckedChange={setShowEpisodeDetails}
                      aria-label="Show episode details"
                    />
                  )}
                  <Select
                    value={selectedSeason?.id}
                    onValueChange={(value) => setSelectedSeasonId(value ?? "")}
                  >
                    <SelectTrigger
                      className="w-40 shrink-0"
                      aria-label="Season"
                    >
                      <SelectValue>
                        {selectedSeason
                          ? `Season ${selectedSeason.number}`
                          : "Select season"}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {detail.seasons.map((season) => (
                          <SelectItem key={season.id} value={season.id}>
                            Season {season.number}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <TabsContent value="episodes" className="flex flex-col gap-4">
                {showEpisodeDetails ? (
                  <div className="grid gap-4 md:grid-cols-2">
                    {selectedSeason?.episodes.map((episode) => (
                      <VideoPlaceHolder
                        key={episode.id}
                        layout="side"
                        video={{
                          id: episode.id,
                          thumbnail: episode.thumbnailUrl ?? "",
                          title: episode.title,
                          description: episode.description,
                          duration: formatVideoDuration(episode.duration),
                        }}
                        channel={{
                          name: detail.channel.name,
                          handle: detail.channel.handle,
                          avatar: detail.channel.avatarUrl ?? undefined,
                        }}
                        href={`/watch?id=${episode.id}&serie=${detail.id}`}
                        thumbnailClassName="w-36 sm:w-40"
                        showChannel={false}
                        showMetadata={false}
                        showActions={false}
                        showDescription
                      />
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-4">
                    {selectedSeason?.episodes.map((episode) => (
                      <Button
                        key={episode.id}
                        nativeButton={false}
                        render={
                          <Link
                            href={`/watch?id=${episode.id}&serie=${detail.id}`}
                            aria-label={`Play episode ${episode.number}`}
                          />
                        }
                        variant="default"
                        size="icon"
                      >
                        {episode.number}
                      </Button>
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="comments" className="flex flex-col gap-4">
                {selectedSeason?.episodes[0] && (
                  <>
                    <h2 className="font-semibold">
                      {selectedSeason.episodes[0].title}
                    </h2>
                    <VideoComments
                      key={selectedSeason.episodes[0].id}
                      videoId={selectedSeason.episodes[0].id}
                    />
                  </>
                )}
              </TabsContent>
            </Tabs>
          ) : detail.kind === "movie" && detail.videoId ? (
            <VideoComments key={detail.videoId} videoId={detail.videoId} />
          ) : null}
        </div>

        <aside className="lg:sticky lg:top-20 lg:self-start">
          <Card className="gap-4 py-4">
            <CardContent className="flex flex-col gap-4 px-4">
              {detail.categories.length > 0 && (
                <div className="flex flex-col gap-2">
                  <CardTitle className="text-base">Genres</CardTitle>
                  <div className="flex flex-wrap gap-2">
                    {detail.categories.map((category) => (
                      <Badge key={category} variant="secondary">
                        {category}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
              {detail.tags.length > 0 && (
                <div className="flex flex-col gap-2">
                  <CardTitle className="text-base">Tags</CardTitle>
                  <div className="flex flex-wrap gap-2">
                    {detail.tags.map((tag) => (
                      <Badge key={tag} variant="outline">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
            <CardHeader className="gap-4 px-4">
              <NavIdentity
                user={{
                  name: detail.channel.name,
                  avatar: detail.channel.avatarUrl,
                }}
                description={`@${detail.channel.handle}`}
                url={`/channel/${detail.channel.handle}`}
                hover
              />
            </CardHeader>
            <CardContent className="flex flex-col gap-3 p-4 border-y">
              <InfoRow
                icon={Film}
                label="Type"
                value={detail.kind === "movie" ? "Movie" : "Series"}
              />
              <InfoRow icon={CalendarDays} label="Release" value={year} />
              {detail.kind === "movie" ? (
                <InfoRow
                  icon={Clock3}
                  label="Duration"
                  value={formatVideoDuration(detail.duration)}
                />
              ) : (
                <InfoRow
                  icon={Layers3}
                  label="Episodes"
                  value={String(episodeCount)}
                />
              )}
              <InfoRow
                icon={Languages}
                label="Language"
                value={detail.languageCode?.toUpperCase() ?? "Unknown"}
              />
              <InfoRow
                icon={Globe2}
                label="Country"
                value={detail.countryCode?.toUpperCase() ?? "Unknown"}
              />
            </CardContent>
            <CardFooter className="flex flex-col items-start gap-2 px-4">
              <CardTitle className="text-base">Introduction</CardTitle>
              <CardDescription className="leading-6">
                {detail.description ??
                  "No introduction is available for this title."}
              </CardDescription>
            </CardFooter>
          </Card>
        </aside>
      </div>
    </div>
  )
}
