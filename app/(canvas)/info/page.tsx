import { VideoCollection } from "@/features/gorbox/collection"
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ movie?: string; serie?: string }>
}) {
  const p = await searchParams
  return (
    <VideoCollection
      kind={p.serie ? "series" : "video"}
      id={p.serie ?? p.movie ?? ""}
    />
  )
}
