import { formatApiPath as formatApiPathForDomains } from "@gorth-com/structure/utils/formatter"
import type { ApiErrorPayload, CallerMethod, CallerToastConfig, EndpointFetchArgs } from "@/modules/utils/interface"
import type { AuthUser, SsoExchangeResponse } from "@/modules/utils/interface"
import type { CatalogCardItem } from "@/utils/video-types"

export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ")
}

export function formatMediaLength(item: CatalogCardItem) {
  if (
    item.category === "Movies" ||
    item.category === "Videos" ||
    item.category === "Shorts"
  ) {
    return item.video.duration
  }

  return `${item.episodes} episodes`
}

export function formatVideoDuration(totalSeconds: number) {
  const seconds = Math.max(0, Math.floor(totalSeconds))
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const remainder = seconds % 60

  return [hours || null, minutes, remainder]
    .filter((value): value is number => value !== null)
    .map((value, index) =>
      index === 0 && !hours ? String(value) : String(value).padStart(2, "0")
    )
    .join(":")
}

export function formatPlayerTime(totalSeconds: number) {
  const seconds = Math.max(
    0,
    Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0)
  )
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const remainder = seconds % 60

  return [hours || null, minutes, remainder]
    .filter((value): value is number => value !== null)
    .map((value) => String(value).padStart(2, "0"))
    .join(":")
}

export function formatRelativeDate(value: string | Date | null | undefined) {
  if (!value) return "Unpublished"

  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return "Unpublished"

  const elapsedSeconds = Math.round((date.getTime() - Date.now()) / 1000)
  const intervals = [
    ["year", 31_536_000],
    ["month", 2_592_000],
    ["week", 604_800],
    ["day", 86_400],
    ["hour", 3_600],
    ["minute", 60],
  ] as const
  const formatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" })

  for (const [unit, seconds] of intervals) {
    if (Math.abs(elapsedSeconds) >= seconds) {
      return formatter.format(Math.round(elapsedSeconds / seconds), unit)
    }
  }

  return formatter.format(elapsedSeconds, "second")
}

export function formatCompactNumber(value: number | string | null | undefined) {
  if (typeof value === "string") return value

  return new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value ?? 0)
}

const internalApiDomains = new Set(["catalog", "demo", "health"])

const externalApiDomains = new Set([
  "billing",
  "discovery",
  "insight",
  "media",
  "notification",
  "payment",
  "resource",
])

// Canonicalize dynamic same-origin query and mutation paths.
export function formatApiPath(path: string) {
  return formatApiPathForDomains(path, internalApiDomains, externalApiDomains)
}
