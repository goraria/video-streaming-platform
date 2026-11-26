"use client"
import { useState } from "react"
import { Button } from "@gorth-com/primitive/custom/button"
import { Input } from "@gorth-com/primitive/default/input"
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
  const channelSelect = (
    <select
      name="channel"
      aria-label="Channel"
      className="rounded-md border bg-background p-2"
    >
      {channels.map((c) => (
        <option key={c.id} value={c.id}>
          {c.name}
        </option>
      ))}
    </select>
  )
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Channel access</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault()
              const f = new FormData(e.currentTarget)
              void action(() =>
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
          >
            {channelSelect}
            <Input name="user" placeholder="Local user UUID" required />
            <select
              name="role"
              aria-label="Channel role"
              className="rounded-md border bg-background p-2"
            >
              {["viewer", "editor", "admin", "remove"].map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
            <Button>Apply access</Button>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Series and episode order</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault()
              const f = new FormData(e.currentTarget)
              void action(async () => {
                const s = await gorboxRequest<{ data: { id: string } }>(
                  "/series",
                  "POST",
                  { channelId: f.get("channel"), title: f.get("title") }
                )
                setSeries(s.data.id)
              })
            }}
          >
            {channelSelect}
            <Input name="title" placeholder="Series title" required />
            <Button>Create series</Button>
          </form>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault()
              const f = new FormData(e.currentTarget)
              void action(() =>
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
          >
            <Input
              name="series"
              value={series}
              onChange={(e) => setSeries(e.target.value)}
              placeholder="Series UUID"
              required
            />
            <select
              name="video"
              aria-label="Episode video"
              required
              className="rounded-md border bg-background p-2"
            >
              {videos.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.title}
                </option>
              ))}
            </select>
            <Input
              name="season"
              type="number"
              min="1"
              defaultValue="1"
              aria-label="Season"
              required
            />
            <Input
              name="number"
              type="number"
              min="1"
              defaultValue="1"
              aria-label="Episode"
              required
            />
            <Button>Set episode order</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
