export const watchQueryKeys = [
  "id",
  "video",
  "short",
  "movie",
  "serie",
  "season",
  "episode",
  "list",
] as const

export type WatchQueryKey = (typeof watchQueryKeys)[number]
export type WatchQuery = Partial<Record<WatchQueryKey, string>>
export type WatchSearchParams = Record<string, string | string[] | undefined>

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const lowerSnakeCasePattern = /^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

export function isUuid(value: string) {
  return uuidPattern.test(value)
}

export function isLowerSnakeCase(value: string) {
  return lowerSnakeCasePattern.test(value)
}

export function parseWatchQuery(searchParams: WatchSearchParams): WatchQuery {
  const query: WatchQuery = {}

  for (const key of watchQueryKeys) {
    const value = firstValue(searchParams[key])

    if (value && isUuid(value)) {
      query[key] = value
    }
  }

  return query
}

export function hasInvalidWatchQuery(searchParams: WatchSearchParams) {
  return Object.entries(searchParams).some(([key, rawValue]) => {
    if (
      !isLowerSnakeCase(key) ||
      !watchQueryKeys.includes(key as WatchQueryKey)
    ) {
      return true
    }

    if (Array.isArray(rawValue) && rawValue.length !== 1) {
      return true
    }

    const value = firstValue(rawValue)
    return value !== undefined && !isUuid(value)
  })
}

export function buildWatchHref(query: WatchQuery) {
  const searchParams = new URLSearchParams()

  for (const key of watchQueryKeys) {
    const value = query[key]

    if (value && isUuid(value)) {
      searchParams.set(key, value)
    }
  }

  const search = searchParams.toString()
  return search ? `/watch?${search}` : "/watch"
}

export function resolveWatchTarget(query: WatchQuery) {
  if (query.episode) return { type: "episode" as const, id: query.episode }
  if (query.movie) return { type: "movie" as const, id: query.movie }
  if (query.short) return { type: "short" as const, id: query.short }
  if (query.video) return { type: "video" as const, id: query.video }
  if (query.id) return { type: "id" as const, id: query.id }
  return null
}
