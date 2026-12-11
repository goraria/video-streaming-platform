"use client"

import { useState } from "react"
import {
  useMutation,
  useQuery,
} from "@gorth-com/primitive/cores/tanstack/query"
import {
  Clock,
  Globe,
  ListVideo,
  Lock,
  Plus,
  ThumbsUp,
} from "@gorth-com/primitive/cores/lucide"
import { Button } from "@gorth-com/primitive/custom/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@gorth-com/primitive/default/dialog"
import {
  Empty,
  EmptyContent,
  EmptyHeader,
  EmptyTitle,
} from "@gorth-com/primitive/default/empty"
import { Spinner } from "@gorth-com/primitive/pattern/spinner"
import { PlaylistCard } from "@/components/playlist"
import { FeedStatistic } from "@/components/statistic"
import { useAuth } from "@/hooks/use-auth"
import { gorboxRequest } from "@/queries/gorbox"
import { formatRelativeDate } from "@/utils/formatter"

import { PlaylistEditorForm } from "@/components/form/playlist-editor"
import type { PlaylistEditorValues } from "@/schemas/playlist-form"
import { playlistVisibilityOptions as visibilityOptions } from "@/utils/renderer"


interface Playlist {
  id: string
  name: string
  visibility: (typeof visibilityOptions)[number]["value"]
  updated_at: string
}

export function VideoPlaylists() {
  const auth = useAuth()
  const [editor, setEditor] = useState<"create" | Playlist | null>(null)
  const playlists = useQuery({
    queryKey: ["gorbox", auth.account?.id, "playlist"],
    queryFn: () => gorboxRequest<{ data: Playlist[] }>("/playlist"),
    enabled: auth.authenticated,
  })
  const save = useMutation({
    mutationFn: (form: PlaylistEditorValues) => {
      if (!editor) throw new Error("No playlist selected.")
      if (editor === "create") {
        return gorboxRequest("/playlist", "POST", {
          name: form.name,
          visibility: form.visibility,
        })
      }
      return gorboxRequest("/playlist/" + editor.id, "PUT", {
        videoIds: form.ids
          .split(/[\s,]+/)
          .filter(Boolean),
      })
    },
    onSuccess: async () => {
      await playlists.refetch()
      setEditor(null)
    },
  })
  const rows = playlists.data?.data ?? []

  function openEditor(target: "create" | Playlist) {
    save.reset()
    setEditor(target)
  }

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-extrabold tracking-tight">Playlists</h1>
        {auth.authenticated && (
          <Button onClick={() => openEditor("create")}>
            <Plus data-icon="inline-start" /> Create playlist
          </Button>
        )}
      </div>
      {playlists.isSuccess && (
        <div className="grid gap-4 md:grid-cols-3">
          <FeedStatistic
            title="Playlists"
            description={rows.length}
            icon={ListVideo}
            color="danger"
          />
          <FeedStatistic
            title="Public"
            description={
              rows.filter((playlist) => playlist.visibility === "public").length
            }
            icon={Globe}
            color="success"
          />
          <FeedStatistic
            title="Private"
            description={
              rows.filter((playlist) => playlist.visibility === "private")
                .length
            }
            icon={Lock}
            color="warning"
          />
        </div>
      )}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <PlaylistCard
          href="/playlist?list=save"
          playlist={{
            id: "save",
            title: "Watch later",
            visibility: "Private",
            icon: Clock,
          }}
          showActions={false}
        />
        <PlaylistCard
          href="/playlist?list=like"
          playlist={{
            id: "like",
            title: "Liked videos",
            visibility: "Private",
            icon: ThumbsUp,
          }}
          showActions={false}
        />
        {rows.map((playlist) => (
          <div
            key={playlist.id}
            className="flex min-w-0 flex-col items-start gap-2"
          >
            <PlaylistCard
              href={`/collection/playlist/${playlist.id}`}
              playlist={{
                id: playlist.id,
                title: playlist.name,
                visibility: visibilityOptions.find(
                  (option) => option.value === playlist.visibility
                )?.label,
                updatedAt: formatRelativeDate(playlist.updated_at),
              }}
              showActions={false}
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => openEditor(playlist)}
            >
              Edit video order
            </Button>
          </div>
        ))}
      </div>
      {auth.loading || (auth.authenticated && playlists.isPending) ? (
        <Spinner variant="infinite" aria-label="Loading playlists" />
      ) : !auth.authenticated || playlists.isError || rows.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>
              {!auth.authenticated
                ? "Sign in to manage your playlists"
                : playlists.isError
                  ? "Unable to load playlists"
                  : "No custom playlists yet"}
            </EmptyTitle>
          </EmptyHeader>
          {!auth.authenticated ? (
            <EmptyContent>
              <Button onClick={() => auth.login("/feed/playlists")}>
                Sign in
              </Button>
            </EmptyContent>
          ) : playlists.isError ? (
            <EmptyContent>
              <Button
                variant="outline"
                onClick={() => void playlists.refetch()}
              >
                Retry
              </Button>
            </EmptyContent>
          ) : null}
        </Empty>
      ) : null}
      <Dialog
        open={editor !== null}
        onOpenChange={(open) => {
          if (!open && !save.isPending) setEditor(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editor === "create" ? "Create playlist" : "Edit video order"}
            </DialogTitle>
            <DialogDescription>
              {editor === "create"
                ? "Choose a name and visibility for your playlist."
                : "Enter every video ID in the order you want. This replaces the current list."}
            </DialogDescription>
          </DialogHeader>
          {editor && (
            <PlaylistEditorForm
              creating={editor === "create"}
              pending={save.isPending}
              error={save.error?.message}
              onSubmit={(value) => save.mutateAsync(value).catch(() => undefined)}
              onCancel={() => setEditor(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </section>
  )
}
