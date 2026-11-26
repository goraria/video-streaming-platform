"use client"
import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import {
  useQuery,
  useQueryClient,
} from "@gorth-com/primitive/cores/tanstack/query"
import { Button } from "@gorth-com/primitive/custom/button"
import { Input } from "@gorth-com/primitive/default/input"
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@gorth-com/primitive/default/card"
import { Spinner } from "@gorth-com/primitive/pattern/spinner"
import {
  gorboxRequest,
  type StudioChannel,
  type StudioVideo,
} from "@/queries/gorbox"
import { caller } from "@/utils/caller"
import { uploadGorboxVideo } from "@/queries/gorbox-upload"
import { useAuth } from "@/hooks/use-auth"
import { StudioCollections } from "@/features/gorbox/studio-collection"
export function VideoStudio() {
  const queryClient = useQueryClient()
  const auth = useAuth(),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [progress, setProgress] = useState(0),
    upload = useRef<AbortController | null>(null)
  const [uploading, setUploading] = useState<string | null>(null)
  useEffect(() => () => upload.current?.abort(), [])
  const q = useQuery({
    queryKey: ["gorbox", auth.account?.id, "studio"],
    queryFn: () =>
      gorboxRequest<{ data: StudioVideo[]; channels: StudioChannel[] }>(
        "/studio"
      ),
    enabled: auth.authenticated,
    refetchInterval: (q) =>
      q.state.data?.data.some((v) => v.status === "processing") ? 5000 : false,
  })
  const buckets = useQuery({
    queryKey: ["gorbox", auth.account?.id, "bucket"],
    queryFn: () =>
      caller<Array<{ bucketName: string; name: string; visibility: string }>>({
        url: "/media/bucket",
        toast: false,
      }),
    enabled: auth.authenticated,
  })
  async function action(fn: () => Promise<unknown>) {
    setBusy(true)
    setError("")
    try {
      await fn()
      await queryClient.invalidateQueries({
        predicate: (query) =>
          [
            "gorbox",
            "videos",
            "channels",
            "search",
            "recommendations",
          ].includes(String(query.queryKey[0])),
      })
    } catch (e) {
      setError(e instanceof Error ? e.message : "Operation failed")
      // Reload versions after a conflict or a lost response before the next edit.
      await q.refetch()
    } finally {
      setBusy(false)
      setUploading(null)
      upload.current = null
    }
  }
  if (!auth.authenticated)
    return <p>Sign in to manage your channel and uploads.</p>
  if (q.isPending) return <Spinner variant="infinite" />
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Creator studio</h1>
      <p className="text-sm text-muted-foreground">
        Private Media uploads · MP4, WebM or MOV · maximum 512 MiB and 2 hours.
        Publishing waits for Media processing.
      </p>
      {(error || q.isError) && (
        <p role="alert" className="text-destructive">
          {error || q.error?.message}
        </p>
      )}
      {buckets.isError && (
        <p role="alert">
          Unable to load upload storage.{" "}
          <Button onClick={() => void buckets.refetch()}>Retry storage</Button>
        </p>
      )}
      <Card>
        <CardHeader>
          <CardTitle>Channel</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            className="flex flex-wrap gap-3"
            onSubmit={(e) => {
              e.preventDefault()
              const f = new FormData(e.currentTarget)
              void action(() =>
                gorboxRequest("/studio/channel", "POST", {
                  name: f.get("name"),
                  handle: f.get("handle"),
                })
              )
            }}
          >
            <Input name="name" placeholder="Channel name" required />
            <Input
              name="handle"
              placeholder="channel-handle"
              pattern="[a-z0-9][a-z0-9-]{2,49}"
              required
            />
            <Button disabled={busy}>Create channel</Button>
          </form>
        </CardContent>
      </Card>
      {(q.data?.channels.length ?? 0) > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Create draft</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              className="flex flex-wrap gap-3"
              onSubmit={(e) => {
                e.preventDefault()
                const f = new FormData(e.currentTarget)
                void action(() =>
                  gorboxRequest("/studio/video", "POST", {
                    channelId: f.get("channel"),
                    title: f.get("title"),
                    type: f.get("type"),
                  })
                )
              }}
            >
              <select
                aria-label="Channel"
                name="channel"
                className="rounded-md border bg-background p-2"
              >
                {q.data?.channels.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <Input name="title" placeholder="Video title" required />
              <select
                name="type"
                aria-label="Content type"
                className="rounded-md border bg-background p-2"
              >
                {["video", "short", "movie", "episode"].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
              <Button disabled={busy}>Create draft</Button>
            </form>
          </CardContent>
        </Card>
      )}
      {q.data?.data.length === 0 && <p>No videos yet.</p>}
      <StudioCollections
        channels={q.data?.channels ?? []}
        videos={q.data?.data ?? []}
        action={action}
      />
      {q.data?.data.map((v) => (
        <Card key={v.id}>
          <CardHeader>
            <CardTitle>{v.title}</CardTitle>
            <p>
              {v.status} · {v.visibility} · version {v.version}
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <form
              className="flex flex-wrap gap-3"
              onSubmit={(e) => {
                e.preventDefault()
                const f = new FormData(e.currentTarget)
                void action(() =>
                  gorboxRequest("/studio/video/" + v.id + "/hls", "POST", {
                    url: String(f.get("hlsUrl") || "") || undefined,
                    duration: Number(f.get("hlsDuration")),
                    version: v.version,
                  })
                )
              }}
            >
              <Input
                name="hlsUrl"
                type="url"
                placeholder="HTTPS .m3u8 URL (blank: use saved source)"
                aria-label="HLS URL"
              />
              <Input
                name="hlsDuration"
                type="number"
                min={1}
                max={7200}
                required
                defaultValue={v.duration || undefined}
                placeholder="Duration in seconds"
                aria-label="HLS duration in seconds"
              />
              <Button disabled={busy || Boolean(v.media_asset_id)}>
                Validate HLS source
              </Button>
            </form>
            <form
              className="flex flex-wrap gap-3"
              onSubmit={(e) => {
                e.preventDefault()
                const f = new FormData(e.currentTarget)
                void action(() =>
                  gorboxRequest("/studio/video/" + v.id, "PATCH", {
                    title: f.get("title"),
                    description: f.get("description"),
                    version: v.version,
                  })
                )
              }}
            >
              <Input
                name="title"
                defaultValue={v.title}
                aria-label="Video title"
              />
              <Input
                name="description"
                defaultValue={v.description}
                aria-label="Video description"
              />
              <Button disabled={busy}>Save details</Button>
            </form>
            <form
              className="flex flex-wrap gap-3"
              onSubmit={(e) => {
                e.preventDefault()
                const f = new FormData(e.currentTarget),
                  file = f.get("file")
                if (!(file instanceof File)) return
                void action(async () => {
                  const abort = new AbortController()
                  upload.current = abort
                  setUploading(v.id)
                  setProgress(0)
                  const assetId = await uploadGorboxVideo(
                    String(f.get("bucket")),
                    v.id,
                    file,
                    abort.signal,
                    setProgress
                  )
                  await gorboxRequest(
                    "/studio/video/" + v.id + "/asset",
                    "POST",
                    { assetId, version: v.version }
                  )
                  upload.current = null
                })
              }}
            >
              <select
                name="bucket"
                aria-label="Private storage bucket"
                required
                className="rounded-md border bg-background p-2"
              >
                <option value="">Select storage</option>
                {buckets.data
                  ?.filter((b) => b.visibility === "private")
                  .map((b) => (
                    <option key={b.bucketName} value={b.bucketName}>
                      {b.name}
                    </option>
                  ))}
              </select>
              <Input
                name="file"
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                required
              />
              <Button disabled={busy}>Upload via Media</Button>
            </form>
            {busy && uploading === v.id && (
              <div role="status">
                Upload {progress}%{" "}
                <Button type="button" onClick={() => upload.current?.abort()}>
                  Cancel upload
                </Button>
              </div>
            )}
            <div className="flex flex-wrap gap-3">
              <Button
                disabled={busy || !v.media_asset_id}
                onClick={() =>
                  void action(() =>
                    gorboxRequest(
                      "/studio/video/" + v.id + "/refresh",
                      "POST",
                      {}
                    )
                  )
                }
              >
                Check processing
              </Button>
              {["draft", "private", "unlisted", "public"].map((visibility) => (
                <Button
                  key={visibility}
                  disabled={
                    busy || (visibility !== "draft" && v.status !== "ready")
                  }
                  variant="outline"
                  onClick={() =>
                    void action(() =>
                      gorboxRequest(
                        "/studio/video/" + v.id + "/publish",
                        "POST",
                        { visibility, version: v.version }
                      )
                    )
                  }
                >
                  {visibility}
                </Button>
              ))}
              <Button
                variant="destructive"
                disabled={busy}
                onClick={() => {
                  if (window.confirm("Delete this video?"))
                    void action(() =>
                      gorboxRequest("/studio/video/" + v.id, "DELETE")
                    )
                }}
              >
                Delete
              </Button>
              <Link href={"/watch?id=" + v.id}>Preview</Link>
              <Button
                disabled={busy || v.status !== "failed"}
                onClick={() =>
                  void action(() =>
                    gorboxRequest(
                      "/studio/video/" + v.id + "/retry",
                      "POST",
                      {}
                    )
                  )
                }
              >
                Retry processing
              </Button>
            </div>
            <form
              className="flex flex-wrap gap-3"
              onSubmit={(e) => {
                e.preventDefault()
                const f = new FormData(e.currentTarget)
                void action(() =>
                  gorboxRequest("/studio/video/" + v.id + "/publish", "POST", {
                    visibility: "scheduled",
                    version: v.version,
                    scheduledAt: new Date(String(f.get("at"))).toISOString(),
                  })
                )
              }}
            >
              <Input
                name="at"
                type="datetime-local"
                aria-label="Publish at"
                required
              />
              <Button disabled={busy || v.status !== "ready"}>
                Schedule publication
              </Button>
            </form>
            <form
              className="flex flex-wrap gap-3"
              onSubmit={(e) => {
                e.preventDefault()
                const f = new FormData(e.currentTarget),
                  file = f.get("caption")
                if (!(file instanceof File)) return
                void action(async () =>
                  gorboxRequest("/studio/video/" + v.id + "/caption", "PUT", {
                    language: f.get("language"),
                    label: f.get("label"),
                    vtt: await file.text(),
                  })
                )
              }}
            >
              <Input name="language" placeholder="vi" required />
              <Input name="label" placeholder="Tiếng Việt" required />
              <Input
                name="caption"
                type="file"
                accept=".vtt,text/vtt"
                required
              />
              <Button disabled={busy}>Save subtitles</Button>
            </form>
          </CardContent>
        </Card>
      ))}
      <Link href="/playlist">Manage playlists</Link>
    </div>
  )
}
