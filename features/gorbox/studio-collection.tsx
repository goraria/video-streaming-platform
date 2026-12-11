"use client"
import { useState } from "react"
import { StudioEditorForm } from "@/components/form/studio-editor"
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@gorth-com/primitive/default/card"
import {
  gorboxRequest,
  type StudioChannel,
  type StudioVideo,
} from "@/queries/gorbox"
export function StudioCollections({
  channels,
  videos,
  action,
}: {
  channels: StudioChannel[]
  videos: StudioVideo[]
  action: (fn: () => Promise<unknown>) => Promise<void>
}) {
  const [series, setSeries] = useState("")
  if (!channels.length) return null
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Channel access</CardTitle>
        </CardHeader>
        <CardContent>
          <StudioEditorForm
            kind="access"
            fields={[
              {
                name: "channel",
                label: "Channel",
                options: channels.map((channel) => ({
                  value: channel.id,
                  label: channel.name,
                })),
              },
              { name: "user", label: "Local user UUID", required: true },
              {
                name: "role",
                label: "Channel role",
                options: ["viewer", "editor", "admin", "remove"].map(
                  (value) => ({ value, label: value })
                ),
              },
            ]}
            submitLabel="Apply access"
            onSubmit={async (f) => {
              await action(() =>
                gorboxRequest(
                  "/studio/channel/" + f.get("channel") + "/member",
                  "PUT",
                  {
                    userId: f.get("user"),
                    role: f.get("role") === "remove" ? null : f.get("role"),
                  }
                )
              )
            }}
          />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Series and episode order</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <StudioEditorForm
            kind="series"
            fields={[
              {
                name: "channel",
                label: "Channel",
                options: channels.map((channel) => ({
                  value: channel.id,
                  label: channel.name,
                })),
              },
              { name: "title", label: "Series title", required: true },
            ]}
            submitLabel="Create series"
            onSubmit={async (f) => {
              await action(async () => {
                const s = await gorboxRequest<{ data: { id: string } }>(
                  "/series",
                  "POST",
                  { channelId: f.get("channel"), title: f.get("title") }
                )
                setSeries(s.data.id)
              })
            }}
          />
          <StudioEditorForm
            key={series}
            kind="episode"
            fields={[
              {
                name: "series",
                label: "Series UUID",
                initial: series,
                required: true,
              },
              {
                name: "video",
                label: "Episode video",
                options: videos.map((video) => ({
                  value: video.id,
                  label: video.title,
                })),
                required: true,
              },
              {
                name: "season",
                label: "Season",
                type: "number",
                initial: "1",
                required: true,
              },
              {
                name: "number",
                label: "Episode",
                type: "number",
                initial: "1",
                required: true,
              },
            ]}
            submitLabel="Set episode order"
            onSubmit={async (f) => {
              await action(() =>
                gorboxRequest(
                  "/series/" + f.get("series") + "/episode",
                  "PUT",
                  {
                    videoId: f.get("video"),
                    season: Number(f.get("season")),
                    number: Number(f.get("number")),
                  }
                )
              )
            }}
          />
        </CardContent>
      </Card>
    </div>
  )
}
