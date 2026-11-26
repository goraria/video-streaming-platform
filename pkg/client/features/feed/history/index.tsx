import {
  CalendarDays,
  Clock3,
  PauseCircle,
  Search,
  Trash2,
} from "@gorth/primitive/cores/lucide"
import { Button } from "@gorth/primitive/custom/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@gorth/primitive/default/card"
import { Input } from "@gorth/primitive/default/input"
import { VideoPlaceHolder } from "@/components/video"

const historyGroups = [
  {
    label: "Today",
    videos: [
      {
        id: "3001",
        title: "Overlay layout for featured video content",
        channel: "Gorth Studio",
        watchedAt: "20 minutes ago",
        progress: "80%",
        duration: "14:02",
        thumbnail: "/logo/logo.png",
      },
      {
        id: "3002",
        title: "Build responsive channel header with actions",
        channel: "Waddles Studio",
        watchedAt: "2 hours ago",
        progress: "35%",
        duration: "08:42",
        thumbnail: "/logo/icon.png",
      },
    ],
  },
  {
    label: "Yesterday",
    videos: [
      {
        id: "3003",
        title: "Video feed performance patterns in Next.js",
        channel: "Frontend Notes",
        watchedAt: "Yesterday",
        progress: "100%",
        duration: "12:48",
        thumbnail: "/logo/logo.png",
      },
      {
        id: "3004",
        title: "Design compact cards for saved playlists",
        channel: "Gorth UI",
        watchedAt: "Yesterday",
        progress: "55%",
        duration: "09:16",
        thumbnail: "/logo/icon.png",
      },
    ],
  },
]

export default function HistoryPage() {
  const watchedThisWeek = historyGroups.reduce(
    (sum, group) => sum + group.videos.length,
    0
  )
  const inProgress = historyGroups.reduce(
    (sum, group) =>
      sum + group.videos.filter((video) => Number.parseInt(video.progress, 10) < 100).length,
    0
  )
  const stats = [
    {
      title: "Watched this week",
      description: `${watchedThisWeek} videos`,
      icon: Clock3,
    },
    {
      title: "In progress",
      description: `${inProgress} videos`,
      icon: PauseCircle,
    },
    {
      title: "Last active",
      description: "20 mins ago",
      icon: CalendarDays,
    },
  ]

  return (
    <div className="grid flex-1 gap-6 lg:grid-cols-3">
      <section className="flex min-w-0 flex-col gap-6 lg:col-span-2">

        <div className="flex flex-col gap-8">
          {historyGroups.map((group) => (
            <div key={group.label} className="flex flex-col gap-3">
              <h2 className="text-base font-semibold">{group.label}</h2>
              <div className="flex flex-col gap-3">
                {group.videos.map((video) => (
                  <div key={video.id} className="border-b pb-3 last:border-b-0">
                    <VideoPlaceHolder
                      video={{
                        id: video.id,
                        thumbnail: video.thumbnail,
                        title: video.title,
                        duration: video.duration,
                        publishedAt: video.watchedAt,
                      }}
                      channel={{
                        name: video.channel,
                        handle: video.channel
                          .toLowerCase()
                          .replaceAll(" ", "-"),
                      }}
                      layout="side"
                      metadataPosition="right"
                      showChannelAvatar={false}
                      thumbnailClassName="w-56 sm:w-64 lg:w-72"
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <aside className="lg:sticky lg:top-20 lg:col-span-1 lg:self-start">
        <Card className="gap-4 py-4">
          <CardHeader className="flex flex-col gap-1 px-4">
            <CardTitle className="text-lg font-semibold leading-tight">Watch history</CardTitle>
            <CardDescription className="truncate">Resume content you were watching and rediscover recent videos.</CardDescription>
            <CardDescription className="text-xs">Your recent watch activity{/* History information */}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 p-4 border-y">
            <div className="relative">
              <Input
                id="search"
                placeholder="Search watch history"
                className="pl-8"
              />
              <Search className="pointer-events-none absolute top-1/2 left-2 size-4 -translate-y-1/2 opacity-50 select-none" />
            </div>

            <div className="flex flex-col gap-3 rounded-md bg-muted/50 p-3">
              {stats.map((stat) => {
                const Icon = stat.icon
                return (
                  <div
                    key={stat.title}
                    className="flex items-center justify-between gap-3 text-sm"
                  >
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <Icon className="size-4" />
                      {stat.title}
                    </span>
                    <strong className="text-primary">{stat.description}</strong>
                  </div>
                )
              })}
            </div>
          </CardContent>
          <CardFooter className="px-4">
            <Button variant="destructive" className="w-full">
              <Trash2 className="size-4" />
              Clear history
            </Button>
          </CardFooter>
        </Card>
      </aside>
    </div>
  )
}
