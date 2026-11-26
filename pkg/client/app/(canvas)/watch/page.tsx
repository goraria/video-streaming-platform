import { redirect } from "next/navigation"
import Watch from "@/app/(canvas)/watch/index"
import {
  buildWatchHref,
  hasInvalidWatchQuery,
  parseWatchQuery,
  type WatchSearchParams,
} from "@/utils/watch"

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<WatchSearchParams>
}) {
  const rawSearchParams = await searchParams
  const query = parseWatchQuery(rawSearchParams)

  if (hasInvalidWatchQuery(rawSearchParams)) {
    redirect(buildWatchHref(query))
  }

  return <Watch query={query} />
}
