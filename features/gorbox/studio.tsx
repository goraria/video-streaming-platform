"use client"
import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import {
  useQuery,
  useQueryClient,
} from "@gorth-com/primitive/cores/tanstack/query"
import { Button } from "@gorth-com/primitive/custom/button"
import { StudioEditorForm } from "@/components/form/studio-editor"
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
import { fetcher } from "@/utils/fetcher"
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
      fetcher<Array<{ bucketName: string; name: string; visibility: string }>>({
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
          <StudioEditorForm
            kind="channel"
            fields={[
              { name: "name", label: "Channel name", required: true },
              { name: "handle", label: "Channel handle", required: true },
            ]}
            submitLabel="Create channel"
            disabled={busy}
            onSubmit={async (f) => {
              await action(() =>
                gorboxRequest("/studio/channel", "POST", {
                  name: f.get("name"),
                  handle: f.get("handle"),
                })
              )
            }}
          />
        </CardContent>
      </Card>
      {(q.data?.channels.length ?? 0) > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Create draft</CardTitle>
          </CardHeader>
          <CardContent>
            <StudioEditorForm
              kind="draft"
              fields={[
                {
                  name: "channel",
                  label: "Channel",
                  options: (q.data?.channels ?? []).map((channel) => ({
                    value: channel.id,
                    label: channel.name,
                  })),
                },
                { name: "title", label: "Video title", required: true },
                {
                  name: "type",
                  label: "Content type",
                  options: ["video", "short", "movie", "episode"].map(
                    (value) => ({ value, label: value })
                  ),
                },
              ]}
              submitLabel="Create draft"
              disabled={busy}
              onSubmit={async (f) => {
                await action(() =>
                  gorboxRequest("/studio/video", "POST", {
                    channelId: f.get("channel"),
                    title: f.get("title"),
                    type: f.get("type"),
                  })
                )
              }}
            />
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
            <StudioEditorForm
              kind="hls"
              fields={[
                {
                  name: "hlsUrl",
                  label: "HLS URL",
                  type: "url",
                  placeholder: "Leave blank to use saved source",
                },
                {
                  name: "hlsDuration",
                  label: "Duration in seconds",
                  type: "number",
                  initial: String(v.duration || ""),
                  required: true,
                },
              ]}
              submitLabel="Validate HLS source"
              disabled={busy || Boolean(v.media_asset_id)}
              onSubmit={async (f) => {
                await action(() =>
                  gorboxRequest("/studio/video/" + v.id + "/hls", "POST", {
                    url: String(f.get("hlsUrl") || "") || undefined,
                    duration: Number(f.get("hlsDuration")),
                    version: v.version,
                  })
                )
              }}
            />
            <StudioEditorForm
              kind="metadata"
              fields={[
                { name: "title", label: "Video title", initial: v.title },
                {
                  name: "description",
                  label: "Video description",
                  initial: v.description ?? "",
                },
              ]}
              submitLabel="Save details"
              disabled={busy}
              onSubmit={async (f) => {
                await action(() =>
                  gorboxRequest("/studio/video/" + v.id, "PATCH", {
                    title: f.get("title"),
                    description: f.get("description"),
                    version: v.version,
                  })
                )
              }}
            />
            <StudioEditorForm
              kind="upload"
              fields={[
                {
                  name: "bucket",
                  label: "Private storage bucket",
                  required: true,
                  options: [
                    { value: "", label: "Select storage" },
                    ...(buckets.data ?? [])
                      .filter((bucket) => bucket.visibility === "private")
                      .map((bucket) => ({
                        value: bucket.bucketName,
                        label: bucket.name,
                      })),
                  ],
                },
                {
                  name: "file",
                  label: "Video file",
                  type: "file",
                  accept: "video/mp4,video/webm,video/quicktime",
                  required: true,
                },
              ]}
              submitLabel="Upload via Media"
              disabled={busy}
              onSubmit={async (f) => {
                const file = f.get("file")
                if (!(file instanceof File)) return
                await action(async () => {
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
            />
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
            <StudioEditorForm
              kind="schedule"
              fields={[
                {
                  name: "at",
                  label: "Publish at",
                  type: "datetime-local",
                  required: true,
                },
              ]}
              submitLabel="Schedule publication"
              disabled={busy || v.status !== "ready"}
              onSubmit={async (f) => {
                await action(() =>
                  gorboxRequest("/studio/video/" + v.id + "/publish", "POST", {
                    visibility: "scheduled",
                    version: v.version,
                    scheduledAt: new Date(String(f.get("at"))).toISOString(),
                  })
                )
              }}
            />
            <StudioEditorForm
              kind="captions"
              fields={[
                {
                  name: "language",
                  label: "Subtitle language",
                  placeholder: "vi",
                  required: true,
                },
                {
                  name: "label",
                  label: "Subtitle label",
                  placeholder: "Tiếng Việt",
                  required: true,
                },
                {
                  name: "caption",
                  label: "Subtitle file",
                  type: "file",
                  accept: ".vtt,text/vtt",
                  required: true,
                },
              ]}
              submitLabel="Save subtitles"
              disabled={busy}
              onSubmit={async (f) => {
                const file = f.get("caption")
                if (!(file instanceof File)) return
                await action(async () =>
                  gorboxRequest("/studio/video/" + v.id + "/caption", "PUT", {
                    language: f.get("language"),
                    label: f.get("label"),
                    vtt: await file.text(),
                  })
                )
              }}
            />
          </CardContent>
        </Card>
      ))}
      <Link href="/playlist">Manage playlists</Link>
    </div>
  )
}
