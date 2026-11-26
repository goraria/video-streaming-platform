"use client"
import Link from "next/link"
import { useQuery } from "@gorth-com/primitive/cores/tanstack/query"
import { Spinner } from "@gorth-com/primitive/pattern/spinner"
import { caller } from "@/utils/caller"
import { gorboxRequest } from "@/queries/gorbox"
import { useAuth } from "@/hooks/use-auth"
export function VideoSaved() {
  const auth = useAuth()
  const q = useQuery({
    queryKey: ["gorbox", auth.account?.id, "saved"],
    queryFn: async () => {
      const rows = await caller<
        Array<{ resource: { resourceId: string; application: string } }>
      >({
        url: "/resource/me/bookmark",
        params: {
          resourceType: "video",
          type: "bookmark",
          limit: 100,
          offset: 0,
        },
        toast: false,
      })
      const data = []
      for (const row of rows) {
        if (row.resource.application !== "video") continue
        try {
          const v = await gorboxRequest<{
            data: { video: { id: string; title: string } }
          }>("/video/view/" + row.resource.resourceId)
          data.push(v.data.video)
        } catch {}
      }
      return data
    },
    enabled: auth.authenticated,
  })
  if (!auth.authenticated) return <p>Sign in to see saved videos.</p>
  if (q.isPending) return <Spinner variant="infinite" />
  if (q.isError) return <p role="alert">{q.error.message}</p>
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold">Watch later</h1>
      {q.data.length === 0 && <p>No saved videos.</p>}
      {q.data.map((v) => (
        <Link
          className="block border-b p-3"
          key={v.id}
          href={"/watch?id=" + v.id}
        >
          {v.title}
        </Link>
      ))}
    </section>
  )
}
