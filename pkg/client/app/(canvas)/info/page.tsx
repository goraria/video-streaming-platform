import type { Metadata } from "next"

import { InfoPage } from "@/features/info"
import { createMockTitleDetail } from "@/utils/title-faker"

export const metadata: Metadata = {
  title: "Title information",
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ movie?: string; serie?: string }>
}) {
  const { movie, serie } = await searchParams
  const kind = serie ? "series" : "movie"
  const seed = serie ?? movie ?? "featured"

  return <InfoPage detail={createMockTitleDetail(kind, seed)} />
}
