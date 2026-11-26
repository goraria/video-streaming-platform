"use client"
import { useState } from "react"
import Link from "next/link"
import { useQuery } from "@gorth-com/primitive/cores/tanstack/query"
import { Button } from "@gorth-com/primitive/custom/button"
import { Input } from "@gorth-com/primitive/default/input"
import { gorboxRequest } from "@/queries/gorbox"
import { useAuth } from "@/hooks/use-auth"
export function VideoPlaylists() {
  const auth = useAuth(),
    [error, setError] = useState("")
  const q = useQuery({
    queryKey: ["gorbox", auth.account?.id, "playlist"],
    queryFn: () =>
      gorboxRequest<{
        data: Array<{ id: string; name: string; visibility: string }>
      }>("/playlist"),
    enabled: auth.authenticated,
  })
  if (!auth.authenticated) return <p>Sign in to manage playlists.</p>
  return (
    <section className="space-y-5">
      <h1 className="text-2xl font-bold">Playlists</h1>
      <form
        className="flex gap-3"
        onSubmit={async (e) => {
          e.preventDefault()
          const f = new FormData(e.currentTarget)
          setError("")
          try {
            await gorboxRequest("/playlist", "POST", {
              name: f.get("name"),
              visibility: f.get("visibility"),
            })
            await q.refetch()
          } catch (e) {
            setError(e instanceof Error ? e.message : "Unable to save")
          }
        }}
      >
        <Input name="name" placeholder="Playlist name" required />
        <select
          name="visibility"
          aria-label="Playlist visibility"
          className="rounded-md border bg-background"
        >
          <option>private</option>
          <option>unlisted</option>
          <option>public</option>
        </select>
        <Button>Create</Button>
      </form>
      {(error || q.isError) && <p role="alert">{error || q.error?.message}</p>}
      {q.data?.data.length === 0 && <p>No playlists yet.</p>}
      {q.data?.data.map((p) => (
        <div key={p.id} className="space-y-3 rounded-xl border p-4">
          <Link href={"/collection/playlist/" + p.id}>
            {p.name} · {p.visibility}
          </Link>
          <form
            className="flex gap-3"
            onSubmit={async (e) => {
              e.preventDefault()
              const f = new FormData(e.currentTarget)
              try {
                await gorboxRequest("/playlist/" + p.id, "PUT", {
                  videoIds: String(f.get("ids"))
                    .split(/[\s,]+/)
                    .filter(Boolean),
                })
                setError("Playlist saved")
              } catch (e) {
                setError(e instanceof Error ? e.message : "Unable to save")
              }
            }}
          >
            <Input
              name="ids"
              placeholder="Video UUIDs in playback order, separated by commas"
              aria-label="Ordered video IDs"
            />
            <Button>Save order</Button>
          </form>
        </div>
      ))}
    </section>
  )
}
