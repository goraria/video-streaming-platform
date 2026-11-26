"use client"
import Link from "next/link"
import { useQuery } from "@gorth-com/primitive/cores/tanstack/query"
import { Button } from "@gorth-com/primitive/custom/button"
import { Spinner } from "@gorth-com/primitive/pattern/spinner"
import { gorboxRequest } from "@/queries/gorbox"
import { useAuth } from "@/hooks/use-auth"
export function VideoCollection({
  kind,
  id,
}: {
  kind: "series" | "playlist" | "video"
  id: string
}) {
  const auth = useAuth()
  const q = useQuery({
    queryKey: ["gorbox", auth.account?.id ?? "guest", kind, id],
    queryFn: () =>
      gorboxRequest<{
        series?: { title: string }
        playlist?: { name: string }
        data: Array<{
          video_id: string
          title: string
          number?: number
          season?: number
        }>
      }>("/" + kind + "/" + id),
    enabled: !!id && kind !== "video",
  })
  if (kind === "video")
    return <Link href={"/watch?id=" + encodeURIComponent(id)}>Watch video</Link>
  if (q.isPending) return <Spinner variant="infinite" />
  if (q.isError)
    return (
      <p role="alert">
        {q.error.message}
        <Button onClick={() => void q.refetch()}>Retry</Button>
      </p>
    )
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold">
        {q.data.series?.title ?? q.data.playlist?.name}
      </h1>
      {q.data.data.length === 0 && <p>No accessible episodes or videos.</p>}
      {q.data.data.map((v) => (
        <Link
          className="block rounded-lg border p-4"
          key={v.video_id}
          href={"/watch?id=" + v.video_id}
        >
          {v.season ? `S${v.season} E${v.number} · ` : ""}
          {v.title}
        </Link>
      ))}
    </section>
  )
}
