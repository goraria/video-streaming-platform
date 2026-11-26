import { VideoCollection } from "@/features/gorbox/collection"
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  return <VideoCollection kind="series" id={(await params).id} />
}
