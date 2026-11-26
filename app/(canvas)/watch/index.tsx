"use client"
import { GorboxWatch } from "@/features/gorbox/watch"
import { resolveWatchTarget, type WatchQuery } from "@/utils/watch"
export default function Watch({ query }: { query: WatchQuery }) {
  const target = resolveWatchTarget(query)
  return <GorboxWatch key={target?.id ?? "none"} id={target?.id ?? ""} />
}
