"use client"
import Link from "next/link"
import { useQuery } from "@gorth-com/primitive/cores/tanstack/query"
import { Button } from "@gorth-com/primitive/custom/button"
import { Spinner } from "@gorth-com/primitive/pattern/spinner"
import { gorboxRequest } from "@/queries/gorbox"
import { useAuth } from "@/hooks/use-auth"
export function VideoHistory() {
  const auth = useAuth()
  const q = useQuery({
    queryKey: ["gorbox", auth.account?.id, "history"],
    queryFn: () =>
      gorboxRequest<{
        data: Array<{
          video_id: string
          title: string
          last_position_seconds: number
        }>
      }>("/me/history"),
    enabled: auth.authenticated,
  })
  if (!auth.authenticated)
    return <p>Sign in to see your private watch history.</p>
  if (q.isPending) return <Spinner variant="infinite" />
  if (q.isError) return <p role="alert">{q.error.message}</p>
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold">Watch history</h1>
      <Button
        onClick={async () => {
          if (!window.confirm("Clear watch history on all devices?")) return
          await gorboxRequest("/me/history", "DELETE")
          await q.refetch()
        }}
      >
        Clear history
      </Button>
      {q.data.data.length === 0 && <p>No watch history.</p>}
      {q.data.data.map((v) => (
        <Link
          className="block border-b p-3"
          href={"/watch?id=" + v.video_id}
          key={v.video_id}
        >
          {v.title} · {v.last_position_seconds}s
        </Link>
      ))}
    </section>
  )
}
