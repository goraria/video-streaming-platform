"use client"

import Image from "next/image"
import Link from "next/link"
import { useMemo, useState } from "react"
import {
  CalendarDays,
  Clock3,
  Film,
  Globe2,
  Languages,
  Layers3,
  Play,
  Plus,
  Star,
} from "@gorth/primitive/cores/lucide"
import { Avatar, AvatarFallback, AvatarImage } from "@gorth/primitive/custom/avatar"
import { Badge } from "@gorth/primitive/custom/badge"
import { Button } from "@gorth/primitive/custom/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@gorth/primitive/custom/tabs"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@gorth/primitive/default/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@gorth/primitive/default/select"
import { Switch } from "@gorth/primitive/default/switch"
import {
  CommentBlock,
  type CommentBlockItem,
} from "@/components/comment-block"
import { VideoPlaceHolder } from "@/components/video"
import { createArtworkFallbackUrl, resolveArtworkUrl } from "@/utils/artwork"
import { formatRelativeDate, formatVideoDuration } from "@/utils/formatter"
import type { TitleDetail } from "@/utils/title-faker"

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
  const [comment, setComment] = useState("")
  const poster = resolveArtworkUrl(detail.posterUrl, detail.id || detail.title)
  const backdrop = resolveArtworkUrl(
    detail.backdropUrl ?? detail.posterUrl,
    `${detail.id}-backdrop`
  )
  const year = detail.releaseDate?.slice(0, 4) ?? "Unknown"
  const watchHref = detail.videoId
    ? `/watch?id=${detail.videoId}${detail.kind === "series" ? `&serie=${detail.id}` : ""}`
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
  const comments = useMemo(
    () =>
      [...detail.comments].sort(
        (left, right) =>
          new Date(right.publishedAt).getTime() -
          new Date(left.publishedAt).getTime()
      ),
    [detail.comments]
  )
  const commentItems = useMemo<CommentBlockItem[]>(
    () =>
      comments.map((item) => ({
        id: item.id,
        name: item.name,
        handle: item.handle,
        avatarUrl: item.avatarUrl,
        content: item.content,
        publishedAt: formatRelativeDate(item.publishedAt),
      })),
    [comments]
  )

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <section className="relative h-[384px] max-h-[384px] overflow-hidden rounded-2xl bg-card">
        <Image
          src={backdrop || createArtworkFallbackUrl(`${detail.id}-backdrop`)}
          alt=""
          fill
          priority
          className="object-cover"
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-linear-to-r from-background via-background/85 to-background/20" />
        <div className="absolute inset-0 bg-linear-to-t from-background via-transparent to-transparent" />

        <div className="relative z-10 h-full p-6">
          <div className="grid h-full min-h-0 w-full gap-6 md:grid-cols-[auto_minmax(0,1fr)]">
            <div className="relative hidden h-full aspect-9/16 overflow-hidden rounded-lg shadow-xl ring-1 ring-border md:block">
              <Image
                src={poster}
                alt={detail.title}
                fill
                className="object-cover"
                sizes="192px"
              />
            </div>

            <div className="flex h-full min-h-0 max-w-3xl flex-col gap-3">
              <div className="flex flex-wrap gap-2">
                {detail.isFeatured ? <Badge variant="default">Featured</Badge> : null}
                {detail.isPremium ? <Badge variant="warning">Premium</Badge> : null}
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
                  <span className="flex items-center gap-1 font-medium text-primary">
                    <Star className="size-4 fill-current" />
                    New
                  </span>
                  <span>{year}</span>
                  {detail.kind === "movie" && detail.duration > 0 ? (
                    <span>{formatVideoDuration(detail.duration)}</span>
                  ) : null}
                  {detail.kind === "series" ? (
                    <span>{seasonCount} seasons · {episodeCount} episodes</span>
                  ) : null}
                </div>

                {detail.tagline ? (
                  <p className="line-clamp-1 text-sm font-medium italic">
                    {detail.tagline}
                  </p>
                ) : null}
                <p className="line-clamp-2 text-sm leading-6 text-muted-foreground">
                  {detail.description ?? "No introduction is available for this title."}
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
                    No episodes available
                  </Button>
                )}
                <Button variant="outline">
                  <Plus className="size-4" />
                  Add to list
                </Button>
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
                  <TabsTrigger value="episodes">Seasons and episodes</TabsTrigger>
                  <TabsTrigger value="comments">Comments</TabsTrigger>
                </TabsList>

                {activeTab === "episodes" ? (
                  <div className="flex shrink-0 items-center gap-4">
                    <Switch
                      checked={showEpisodeDetails}
                      onCheckedChange={setShowEpisodeDetails}
                      aria-label="Show episode details"
                    />
                    <Select
                      value={selectedSeason?.id}
                      onValueChange={(value) => setSelectedSeasonId(value ?? "")}
                    >
                      <SelectTrigger className="w-40 shrink-0">
                        <SelectValue>
                          {selectedSeason
                            ? `Season ${selectedSeason.number}`
                            : "Select season"}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {detail.seasons.map((season) => (
                          <SelectItem key={season.id} value={season.id}>
                            Season {season.number}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ) : null}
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
                          thumbnail: "",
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
                <CommentBlock
                  items={commentItems}
                  value={comment}
                  showTitle={false}
                  onValueChange={setComment}
                  placeholder="Write a comment..."
                />
              </TabsContent>
            </Tabs>
          ) : null}
        </div>

        <aside className="lg:sticky lg:top-20 lg:self-start">
          <Card className="gap-4 py-4">
            <CardContent className="flex flex-col gap-4 px-4">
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
            </CardContent>
            <CardHeader className="gap-4 px-4">
              <Link
                href={`/channel/${detail.channel.handle}`}
                className="flex items-center gap-3"
              >
                <Avatar>
                  {detail.channel.avatarUrl ? (
                    <AvatarImage
                      src={detail.channel.avatarUrl}
                      alt={detail.channel.name}
                    />
                  ) : null}
                  <AvatarFallback>
                    {detail.channel.name.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate font-medium">{detail.channel.name}</p>
                  <p className="truncate text-sm text-muted-foreground">
                    @{detail.channel.handle}
                  </p>
                </div>
              </Link>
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
                <InfoRow icon={Layers3} label="Episodes" value={String(episodeCount)} />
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
                {detail.description ?? "No introduction is available for this title."}
              </CardDescription>
            </CardFooter>
          </Card>
        </aside>
      </div>
    </div>
  )
}
