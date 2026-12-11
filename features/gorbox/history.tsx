"use client"

import { useState } from "react"
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@gorth-com/primitive/cores/tanstack/query"
import { Button } from "@gorth-com/primitive/custom/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@gorth-com/primitive/default/card"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@gorth-com/primitive/default/alert-dialog"
import { Input } from "@gorth-com/primitive/default/input"
import { Trash2 } from "@gorth-com/primitive/cores/lucide"
import { Spinner } from "@gorth-com/primitive/pattern/spinner"
import { VideoPlaceHolder } from "@/components/video"
import { gorboxRequest } from "@/queries/gorbox"
import { useAuth } from "@/hooks/use-auth"
import { formatVideoDuration } from "@/utils/formatter"
import { createArtworkFallbackUrl } from "@/utils/artwork"

interface HistoryEntry {
  video_id: string
  title: string
  channel_name: string
  last_position_seconds: number
  last_watched_at: string
  completed: boolean
}

function historyDay(value: string, today: Date, yesterday: Date) {
  const day = new Date(value)
  if (day.toDateString() === today.toDateString()) return "Today"
  if (day.toDateString() === yesterday.toDateString()) return "Yesterday"
  return day.toLocaleDateString(undefined, { dateStyle: "long" })
}

export function VideoHistory() {
  const auth = useAuth()
  const client = useQueryClient()
  const [search, setSearch] = useState("")
  const queryKey = ["gorbox", auth.account?.id, "history"] as const
  const history = useQuery({
    queryKey,
    queryFn: () => gorboxRequest<{ data: HistoryEntry[] }>("/me/history"),
    enabled: auth.authenticated,
  })
  const clear = useMutation({
    mutationFn: (key: typeof queryKey) =>
      gorboxRequest("/me/history", "DELETE").then(() => key),
    onSuccess: (key) => client.setQueryData(key, { data: [] }),
  })
  const entries = history.data?.data ?? []
  const term = search.trim().toLowerCase()
  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(today.getDate() - 1)
  const groups = new Map<string, HistoryEntry[]>()
  for (const entry of entries) {
    if (!`${entry.title} ${entry.channel_name}`.toLowerCase().includes(term))
      continue
    const day = historyDay(entry.last_watched_at, today, yesterday)
    const group = groups.get(day)
    if (group) group.push(entry)
    else groups.set(day, [entry])
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Watch history</h1>
      {auth.loading ? (
        <Spinner variant="infinite" aria-label="Loading history" />
      ) : !auth.authenticated ? (
        <Card>
          <CardContent>Sign in to see your private watch history.</CardContent>
        </Card>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-3">
          <section
            className="min-w-0 space-y-6 lg:col-span-2"
            aria-label="Recently watched"
          >
            {history.isPending && (
              <Spinner variant="infinite" aria-label="Loading history" />
            )}
            {history.isError && (
              <div role="alert" className="flex items-center gap-3">
                <p>Unable to load watch history.</p>
                <Button
                  variant="outline"
                  onClick={() => void history.refetch()}
                >
                  Retry
                </Button>
              </div>
            )}
            {history.isSuccess && groups.size === 0 && (
              <Card className="border-dashed">
                <CardContent className="text-muted-foreground">
                  {entries.length
                    ? "No videos match your search."
                    : "No watch history yet."}
                </CardContent>
              </Card>
            )}
            {Array.from(groups, ([day, videos]) => (
              <section key={day} className="space-y-3">
                <h2 className="font-semibold">{day}</h2>
                {videos.map((video) => (
                  <VideoPlaceHolder
                    key={video.video_id}
                    layout="side"
                    showChannel={false}
                    showMetadata={false}
                    showActions={false}
                    showDescription
                    thumbnailClassName="w-2/5 max-w-64"
                    badge={video.completed ? "Watched" : undefined}
                    video={{
                      id: video.video_id,
                      title: video.title,
                      thumbnail: createArtworkFallbackUrl(video.video_id),
                      description: `${video.channel_name} · Watched to ${formatVideoDuration(video.last_position_seconds)}`,
                    }}
                  />
                ))}
              </section>
            ))}
          </section>
          <aside className="row-start-1 lg:sticky lg:top-20 lg:col-start-3">
            <Card>
              <CardHeader>
                <CardTitle>Manage history</CardTitle>
                <CardDescription>
                  {history.isSuccess
                    ? `${entries.length} recently watched`
                    : "Search or clear your watch history"}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Input
                  type="search"
                  aria-label="Search watch history"
                  placeholder="Search watch history"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
                <AlertDialog>
                  <AlertDialogTrigger
                    render={
                      <Button
                        variant="destructive"
                        disabled={!entries.length || clear.isPending}
                      />
                    }
                  >
                    <Trash2 /> Clear history
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Clear watch history?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This removes your watch history across all devices.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        variant="destructive"
                        onClick={() => clear.mutate(queryKey)}
                      >
                        Clear history
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
                {clear.isError && (
                  <p role="alert" className="text-sm text-destructive">
                    Unable to clear watch history.
                  </p>
                )}
              </CardContent>
            </Card>
          </aside>
        </div>
      )}
    </div>
  )
}
