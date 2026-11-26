"use client"
import Link from "next/link"
import { useQuery } from "@gorth-com/primitive/cores/tanstack/query"
import { Spinner } from "@gorth-com/primitive/pattern/spinner"
import { Button } from "@gorth-com/primitive/custom/button"
import { gorboxRequest } from "@/queries/gorbox"
export function VideoSeries() {
  const q = useQuery({
    queryKey: ["gorbox", "public-series"],
    queryFn: () =>
      gorboxRequest<{
        data: Array<{
          id: string
          title: string
          description: string
          channel_name: string
        }>
      }>("/series"),
  })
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
      <h1 className="text-2xl font-bold">Series</h1>
      {q.data.data.length === 0 && <p>No published series.</p>}
      {q.data.data.map((s) => (
        <Link
          className="block space-y-2 rounded-xl border p-5"
          key={s.id}
          href={"/collection/series/" + s.id}
        >
          <h2 className="font-semibold">{s.title}</h2>
          <p className="text-sm text-muted-foreground">{s.channel_name}</p>
          <p>{s.description}</p>
        </Link>
      ))}
    </section>
  )
}
