"use client"

import React, { useEffect, useMemo, useState } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { Card } from "@gorth-com/primitive/default/card"
import { Badge } from "@gorth-com/primitive/custom/badge"
import {
  NavIdentity,
  NavProfile,
} from "@gorth-com/primitive/dashboard/nav-user"
import { Button } from "@gorth-com/primitive/custom/button"
import { useProgress } from "@gorth-com/primitive/cores/progress/next"
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@gorth-com/primitive/custom/tabs"
import {
  Globe,
  MapPin,
  Calendar,
  Users,
  Video,
  Eye,
  Award,
  Heart,
  Share2,
  Bell,
  ChevronLeft,
  ChevronRight,
  Ellipsis,
} from "@gorth-com/primitive/cores/lucide"
import Background from "@gorth-com/primitive/assets/background/profile-banner.png"
import Abstr from "/public/logo/abstr.jpeg"
import { HorizontalCarousel } from "@/components/element/horizontal-carousel"
import { PlaylistCard } from "@/components/playlist"
import { VideoPlaceHolder } from "@/components/video"
import { resolveArtworkUrl } from "@/utils/artwork"
import {
  cn,
  formatCompactNumber,
  formatRelativeDate,
  formatVideoDuration,
} from "@/utils/formatter"
import {
  useChannelByHandleQuery,
  useChannelVideoPageQuery,
  videoFeedPageSize,
  type VideoFeedItem,
} from "@/queries/videos"

const channelTabs = [
  { id: "home", label: "Home" },
  { id: "videos", label: "Videos" },
  { id: "shorts", label: "Shorts" },
  { id: "playlists", label: "Playlists" },
  { id: "community", label: "Community" },
  { id: "about", label: "About" },
]

function toChannelVideo(item: VideoFeedItem) {
  return {
    id: item.video.id,
    title: item.video.title,
    duration: formatVideoDuration(item.video.duration),
    publishedAt: formatRelativeDate(item.video.publishedAt),
    views: item.video.views,
    thumbnail: resolveArtworkUrl(item.video.thumbnailUrl, item.video.id),
    type: item.video.type,
  }
}

export interface ProfilePageProps {
  handle: string
  initialTab?: string
  initialPageIndex?: number
  videoRoute?: boolean
}

export default function ProfilePage({
  handle,
  initialTab = "home",
  initialPageIndex = 0,
  videoRoute = false,
}: ProfilePageProps) {
  const router = useRouter()
  const [isSubscribed, setIsSubscribed] = useState(false)
  const [activeTab, setActiveTab] = useState(initialTab)
  const [localPageIndex, setPageIndex] = useState(initialPageIndex)
  const pageIndex = videoRoute ? initialPageIndex : localPageIndex
  const channelQuery = useChannelByHandleQuery(handle)
  const videosQuery = useChannelVideoPageQuery({
    handle,
    pageIndex,
    pageSize: videoFeedPageSize,
  })
  const recentVideosQuery = useChannelVideoPageQuery({
    handle,
    pageIndex: 0,
    pageSize: 12,
  })
  const channel = channelQuery.data

  function changeTab(tab: string) {
    if (tab === "videos") {
      router.push(`/channel/${encodeURIComponent(handle)}/video?page=1`)
      return
    }

    if (videoRoute) {
      router.push(
        `/channel/${encodeURIComponent(handle)}${
          tab === "home" ? "" : `?tab=${encodeURIComponent(tab)}`
        }`
      )
      return
    }

    setActiveTab(tab)
  }

  function changeVideoPage(nextPageIndex: number) {
    setPageIndex(nextPageIndex)

    if (videoRoute) {
      router.push(
        `/channel/${encodeURIComponent(handle)}/video?page=${nextPageIndex + 1}`,
        { scroll: true }
      )
      window.scrollTo({ top: 0, behavior: "instant" })
    }
  }

  const channelProfile = {
    name: channel?.name ?? handle,
    handle: `@${channel?.handle ?? handle}`,
    subscribers: `${formatCompactNumber(channel?.subscribers)} subscribers`,
    videosCount: `${formatCompactNumber(channel?.videos)} videos`,
    description: channel?.description
      ? [channel.description]
      : ["This channel has not added a description yet."],
    links: [
      { title: "waddles.dev", href: "https://waddles.dev" },
      { title: "GitHub Profile", href: "https://github.com" },
      { title: "Figma Designs", href: "https://figma.com" },
    ],
    url: "youtube.com/@waddles",
    location: "San Francisco, CA",
    joined: channel?.createdAt
      ? `Joined ${new Date(channel.createdAt).toLocaleDateString("en-US", {
          month: "long",
          day: "numeric",
          year: "numeric",
        })}`
      : "",
    views: `${formatCompactNumber(channel?.views)} views`,
    avatar: channel?.avatarUrl ?? Abstr.src,
    banner: channel?.bannerUrl ?? Background,
  }

  const channelVideos = useMemo(
    () => (videosQuery.data?.data ?? []).map(toChannelVideo),
    [videosQuery.data]
  )
  const recentVideos = useMemo(
    () => (recentVideosQuery.data?.data ?? []).map(toChannelVideo),
    [recentVideosQuery.data]
  )

  const featuredVideo = recentVideos[0]
  const pagination = videosQuery.data?.pagination

  return (
    <div className="flex-1 space-y-6 text-left">
      {/* Banner / Cover Header */}
      <Card className="overflow-hidden border-border/40 bg-card/45 backdrop-blur-xs py-0">
        <div className="relative h-48 sm:h-64 w-full overflow-hidden bg-muted">
          <Image
            src={channelProfile.banner}
            alt="Channel banner"
            fill
            priority
            sizes="100vw"
            className="object-cover"
            unoptimized={
              typeof channelProfile.banner === "string" &&
              channelProfile.banner.startsWith("http")
            }
          />
        </div>
        <div className="px-6 pb-6">
          <div className="flex flex-col items-start gap-6 text-left md:flex-row md:items-end">
            <NavProfile
              user={{
                name: channelProfile.name,
                avatar: channelProfile.avatar,
              }}
              className="-mt-13 size-32 shrink-0 rounded-[calc(var(--radius)*1.8+4px)] border-4 border-background bg-background shadow-lg"
            />
            <div className="flex flex-col min-w-0 flex-1 self-end gap-1">
              <div className="flex flex-wrap items-center justify-start gap-2">
                <h2 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-1.5">
                  {channelProfile.name}
                  <Award className="size-5 text-primary shrink-0" />
                </h2>
                <Badge variant="secondary" className="text-xs font-medium">
                  Verified Partner
                </Badge>
              </div>
              <div className="flex flex-wrap items-center justify-start gap-2 text-sm text-muted-foreground">
                <span className="font-semibold text-foreground">
                  {channelProfile.handle}
                </span>
                <span>•</span>
                <span>{channelProfile.subscribers}</span>
                <span>•</span>
                <span>{channelProfile.videosCount}</span>
              </div>

              <p className="max-w-2xl text-left text-xs text-muted-foreground line-clamp-1">
                {channelProfile.description[0]}
              </p>
            </div>

            {/* Channel actions */}
            <div className="ml-auto flex shrink-0 flex-wrap items-center justify-end gap-2 self-end">
              <Button
                onClick={() => setIsSubscribed(!isSubscribed)}
                className={cn(
                  "font-bold px-6",
                  isSubscribed
                    ? "bg-muted text-muted-foreground hover:bg-muted/80 gap-1.5"
                    : "bg-primary text-primary-foreground hover:bg-primary/90"
                )}
              >
                {isSubscribed ? (
                  <>
                    <Bell className="size-4 animate-bounce" />
                    Subscribed
                  </>
                ) : (
                  "Subscribe"
                )}
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="size-9"
                title="Share Channel"
              >
                <Share2 className="size-4" />
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {/* Tabs Layout */}
      <Tabs value={activeTab} onValueChange={changeTab} className="w-full">
        <div className="overflow-x-auto">
          <TabsList className="w-max justify-start">
            {channelTabs.map((tab) => (
              <TabsTrigger key={tab.id} value={tab.id}>
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        {/* Home Tab */}
        <TabsContent value="home" className="space-y-6 pt-6">
          {/* Featured Video Spotlight */}
          {featuredVideo ? (
            <div className="border-b border-border/40 pb-6">
              <VideoPlaceHolder
                layout="side"
                size="lg"
                metadataPosition="right"
                video={featuredVideo}
                badge={featuredVideo.type}
                channel={{
                  name: channelProfile.name,
                  handle: channelProfile.handle.replace("@", ""),
                  avatar: channelProfile.avatar,
                }}
                className="items-stretch gap-6 lg:w-1/2"
                thumbnailClassName="w-1/2 max-w-none basis-1/2 rounded-xl"
                contentClassName="flex basis-1/2 items-center [&>div]:w-full [&_h3]:line-clamp-2 [&_h3]:text-2xl [&_h3]:font-bold"
              />
            </div>
          ) : null}

          {/* Videos Grid */}
          <HorizontalCarousel
            id="recent-uploads"
            title="Recent Uploads"
            items={recentVideos}
            getKey={(video) => video.id}
            onViewAll={() => changeTab("videos")}
            renderItem={(video) => (
              <VideoPlaceHolder
                video={video}
                badge={video.type}
                channel={{
                  name: channelProfile.name,
                  handle: channelProfile.handle.replace("@", ""),
                  avatar: channelProfile.avatar,
                }}
              />
            )}
          />
        </TabsContent>

        {/* Videos Tab */}
        <TabsContent value="videos" className="pt-6">
          <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {channelVideos.map((video) => (
              <VideoPlaceHolder
                key={video.id}
                video={video}
                badge={video.type}
                channel={{
                  name: channelProfile.name,
                  handle: channelProfile.handle.replace("@", ""),
                  avatar: Abstr.src,
                }}
              />
            ))}
          </div>
          <ChannelVideoPagination
            pageIndex={pageIndex}
            pageSize={videoFeedPageSize}
            total={pagination?.total ?? 0}
            pageCount={pagination?.pageCount ?? 0}
            disabled={videosQuery.isFetching}
            onPageChange={changeVideoPage}
          />
        </TabsContent>

        {/* Shorts Tab */}
        <TabsContent value="shorts" className="pt-6">
          <div className="grid gap-4 grid-cols-2 sm:grid-cols-4 lg:grid-cols-6">
            {[1, 2, 3, 4].map((i) => (
              <Card
                key={i}
                className="group overflow-hidden border-border/40 bg-card/60 relative aspect-[9/16] hover:border-primary/30 transition-all"
              >
                <Image
                  src="/assets/logo/icon.png"
                  alt="Short video thumbnail"
                  fill
                  className="object-cover opacity-75 group-hover:scale-105 transition-transform"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex flex-col justify-end p-3 text-white">
                  <h5 className="font-bold text-xs line-clamp-2">
                    Creative coding techniques for designers #shorts
                  </h5>
                  <p className="text-[10px] text-white/80 mt-1">120K views</p>
                </div>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Playlists Tab */}
        <TabsContent value="playlists" className="pt-6">
          <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3">
            <PlaylistCard
              playlist={{
                id: "nextjs-16-tutorials",
                title: "Next.js 16 Tutorials",
                count: 12,
                updatedAt: "2 days ago",
                thumbnails: ["/assets/logo/logo.png"],
                videos: channelVideos.map((video) => ({
                  id: video.id,
                  title: video.title,
                  channel: channelProfile.name,
                  duration: video.duration,
                  thumbnail: video.thumbnail,
                  meta: video.publishedAt,
                })),
              }}
            />
          </div>
        </TabsContent>

        {/* Community Tab */}
        <TabsContent value="community" className="pt-6 space-y-4">
          <Card className="border-border/40 bg-card/45 backdrop-blur-xs p-6">
            <div className="flex gap-3">
              <div className="min-w-0 flex-1">
                <NavIdentity
                  user={{ name: channelProfile.name, avatar: Abstr.src }}
                  description="3 days ago"
                  url={`/channel/${channelProfile.handle.replace(/^@/, "")}`}
                  hover
                />
                <p className="text-sm text-foreground mt-3">
                  Hey team! We are dropping a massive guide on optimize layout
                  performance in Next.js Turbopack this Friday. Leave a like if
                  you are excited! 🚀
                </p>
                <div className="flex items-center gap-4 mt-4 text-xs text-muted-foreground">
                  <button className="flex items-center gap-1 hover:text-primary">
                    <Heart className="size-3.5" /> 248
                  </button>
                  <button className="hover:text-primary">Share</button>
                </div>
              </div>
            </div>
          </Card>
        </TabsContent>

        {/* About Tab */}
        <TabsContent value="about" className="pt-6">
          <div className="grid gap-8 md:grid-cols-12">
            <div className="md:col-span-8 space-y-6">
              <div className="space-y-3">
                <h4 className="font-bold text-lg border-b border-border/40 pb-2">
                  Description
                </h4>
                {channelProfile.description.map((desc, i) => (
                  <p
                    key={i}
                    className="text-sm text-muted-foreground leading-relaxed"
                  >
                    {desc}
                  </p>
                ))}
              </div>

              <div className="space-y-3">
                <h4 className="font-bold text-lg border-b border-border/40 pb-2">
                  Links
                </h4>
                <div className="grid gap-2 sm:grid-cols-2">
                  {channelProfile.links.map((link, i) => (
                    <a
                      key={i}
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-primary hover:underline flex items-center gap-1.5"
                    >
                      <Globe className="size-4" />
                      {link.title}
                    </a>
                  ))}
                </div>
              </div>
            </div>

            <div className="md:col-span-4 bg-muted/30 border border-border/40 rounded-xl p-6 h-max space-y-4">
              <h4 className="font-bold text-sm uppercase tracking-wider text-muted-foreground">
                Channel Stats
              </h4>
              <ul className="space-y-4 text-sm">
                <li className="flex items-center gap-2 text-foreground">
                  <Globe className="size-4 text-muted-foreground" />
                  <span className="text-muted-foreground font-medium">
                    Link:
                  </span>
                  <span className="truncate">{channelProfile.url}</span>
                </li>
                <li className="flex items-center gap-2 text-foreground">
                  <MapPin className="size-4 text-muted-foreground" />
                  <span className="text-muted-foreground font-medium">
                    Location:
                  </span>
                  <span>{channelProfile.location}</span>
                </li>
                <li className="flex items-center gap-2 text-foreground">
                  <Calendar className="size-4 text-muted-foreground" />
                  <span className="text-muted-foreground font-medium">
                    Joined:
                  </span>
                  <span>{channelProfile.joined}</span>
                </li>
                <li className="flex items-center gap-2 text-foreground">
                  <Users className="size-4 text-muted-foreground" />
                  <span className="text-muted-foreground font-medium">
                    Subscribers:
                  </span>
                  <span>{channelProfile.subscribers}</span>
                </li>
                <li className="flex items-center gap-2 text-foreground">
                  <Video className="size-4 text-muted-foreground" />
                  <span className="text-muted-foreground font-medium">
                    Videos:
                  </span>
                  <span>{channelProfile.videosCount}</span>
                </li>
                <li className="flex items-center gap-2 text-foreground">
                  <Eye className="size-4 text-muted-foreground" />
                  <span className="text-muted-foreground font-medium">
                    Total Views:
                  </span>
                  <span>{channelProfile.views}</span>
                </li>
              </ul>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}

interface ChannelVideoPaginationProps {
  pageIndex: number
  pageSize: number
  total: number
  pageCount: number
  disabled: boolean
  onPageChange: (pageIndex: number) => void
}

function ChannelVideoPagination({
  pageIndex,
  pageSize,
  total,
  pageCount,
  disabled,
  onPageChange,
}: ChannelVideoPaginationProps) {
  const { start, stop } = useProgress()
  const progressPending = React.useRef(false)

  useEffect(() => {
    if (!progressPending.current || disabled) return
    progressPending.current = false
    stop()
  }, [disabled, pageIndex, stop])

  if (pageCount <= 1) return null

  const currentPage = pageIndex + 1
  const first = pageIndex * pageSize + 1
  const last = Math.min((pageIndex + 1) * pageSize, total)
  const pages: (number | "ellipsis-start" | "ellipsis-end")[] = []

  if (pageCount <= 7) {
    for (let page = 1; page <= pageCount; page += 1) pages.push(page)
  } else if (currentPage <= 4) {
    pages.push(1, 2, 3, 4, 5, "ellipsis-end", pageCount)
  } else if (currentPage >= pageCount - 3) {
    pages.push(
      1,
      "ellipsis-start",
      pageCount - 4,
      pageCount - 3,
      pageCount - 2,
      pageCount - 1,
      pageCount
    )
  } else {
    pages.push(
      1,
      "ellipsis-start",
      currentPage - 1,
      currentPage,
      currentPage + 1,
      "ellipsis-end",
      pageCount
    )
  }

  function changePage(nextPageIndex: number) {
    if (
      disabled ||
      nextPageIndex === pageIndex ||
      nextPageIndex < 0 ||
      nextPageIndex >= pageCount
    ) {
      return
    }

    progressPending.current = true
    start()
    onPageChange(nextPageIndex)
  }

  return (
    <div className="mt-6 flex flex-col items-center justify-between gap-3 sm:flex-row">
      <p className="text-sm text-muted-foreground">
        Showing <strong className="text-primary">{first}</strong> to{" "}
        <strong className="text-primary">{last}</strong> of{" "}
        <strong className="text-primary">{total}</strong> videos
      </p>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Previous page"
          disabled={disabled || pageIndex === 0}
          onClick={() => changePage(pageIndex - 1)}
        >
          <ChevronLeft className="size-4" />
        </Button>
        {pages.map((page) =>
          typeof page === "number" ? (
            <Button
              key={page}
              type="button"
              variant={page === currentPage ? "default" : "outline"}
              size="icon"
              aria-label={`Go to page ${page}`}
              aria-current={page === currentPage ? "page" : undefined}
              disabled={disabled}
              onClick={() => changePage(page - 1)}
            >
              {page}
            </Button>
          ) : (
            <Button
              key={page}
              type="button"
              variant="outline"
              size="icon"
              className="text-muted-foreground disabled:opacity-100"
              disabled
              tabIndex={-1}
              aria-hidden="true"
            >
              <Ellipsis className="size-4" />
            </Button>
          )
        )}
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Next page"
          disabled={disabled || pageIndex >= pageCount - 1}
          onClick={() => changePage(pageIndex + 1)}
        >
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </div>
  )
}
