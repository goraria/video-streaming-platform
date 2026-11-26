import { notFound } from "next/navigation"
import { VideoFeed } from "@/features/feed/videos"
export default async function Page({
  params,
}: {
  params: Promise<{ category: string }>
}) {
  const { category } = await params
  if (!["music", "gaming", "news", "sport"].includes(category)) notFound()
  return (
    <section className="space-y-5">
      <h1 className="text-2xl font-bold capitalize">{category}</h1>
      <VideoFeed category={category} showFilters={false} />
    </section>
  )
}
