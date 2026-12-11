import { notFound } from "next/navigation"
import { MovieInfo, SeriesInfo } from "@/features/info/catalog"
import { isUuid } from "@/utils/watch"
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ movie?: string; serie?: string }>
}) {
  const { movie, serie } = await searchParams
  if (typeof serie === "string" && isUuid(serie))
    return <SeriesInfo id={serie} />
  if (typeof movie === "string" && isUuid(movie))
    return <MovieInfo id={movie} />
  notFound()
}
