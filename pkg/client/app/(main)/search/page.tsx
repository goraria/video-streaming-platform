import type { Metadata } from "next"
import { SearchPage } from "@/features/search"
import type { SearchResultType } from "@/services/search"

export const metadata: Metadata = {
  title: "Search",
}

const resultTypes = new Set<SearchResultType | "all">([
  "all",
  "video",
  "short",
  "movie",
  "episode",
  "trailer",
  "extra",
  "series",
])

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    query?: string
    type?: string
  }>
}) {
  const params = await searchParams
  const query = params.query?.trim().slice(0, 120) ?? ""
  const type = resultTypes.has(params.type as SearchResultType | "all")
    ? (params.type as SearchResultType | "all")
    : "all"
  return <SearchPage query={query} type={type} />
}
