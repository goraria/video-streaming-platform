import { en, Faker } from "@faker-js/faker"

import { createArtworkUrl } from "@/utils/artwork"
import { getStringSeed } from "@/utils/formatter"

export interface TitleDetail {
  kind: "movie" | "series"
  id: string
  videoId: string | null
  title: string
  originalTitle: string | null
  description: string | null
  tagline: string | null
  posterUrl: string | null
  backdropUrl: string | null
  ageRating: string | null
  languageCode: string | null
  duration: number
  releaseDate: string | null
  countryCode: string | null
  isPremium: boolean
  isFeatured: boolean
  metadata: Record<string, unknown>
  categories: string[]
  tags: string[]
  seasons?: Array<{
    id: string
    number: number
    title: string
    episodes: Array<{
      id: string
      number: number
      title: string
      description: string
      duration: number
    }>
  }>
  comments: Array<{
    id: string
    name: string
    handle: string
    avatarUrl: string | null
    content: string
    publishedAt: string
  }>
  channel: {
    id: string
    name: string
    handle: string
    avatarUrl: string | null
  }
}

export function createMockTitleDetail(
  kind: "movie" | "series",
  value: string = kind
): TitleDetail {
  const seed = getStringSeed(`${kind}-${value}`)
  const faker = new Faker({ locale: [en] })
  faker.seed(seed)

  const channelName = `${faker.company.name()} Studio`
  const year = faker.number.int({ min: 1995, max: 2026 })
  const genres = faker.helpers.arrayElements(
    ["Action", "Adventure", "Drama", "Fantasy", "Mystery", "Science Fiction", "Thriller"],
    3
  )
  const seasons =
    kind === "series"
      ? [12, 15, 24, 20].map((episodeCount, index) => ({
            id: faker.string.uuid(),
            number: index + 1,
            title: `Season ${index + 1}`,
            episodes: Array.from({ length: episodeCount }, (_, episodeIndex) => ({
              id: faker.string.uuid(),
              number: episodeIndex + 1,
              title: `Episode ${episodeIndex + 1}: ${faker.book.title()}`,
              description: faker.lorem.sentence(),
              duration: faker.number.int({ min: 2_100, max: 3_900 }),
            })),
          }))
      : undefined

  return {
    kind,
    id: faker.string.uuid(),
    videoId: faker.string.uuid(),
    title: faker.book.title(),
    originalTitle: faker.book.title(),
    description: faker.lorem.paragraphs(2),
    tagline: kind === "movie" ? faker.company.catchPhrase() : null,
    posterUrl: createArtworkUrl(seed + 1),
    backdropUrl: createArtworkUrl(seed + 2),
    ageRating: faker.helpers.arrayElement(["PG", "PG-13", "T16", "T18"]),
    languageCode: faker.helpers.arrayElement(["en", "ja", "ko", "vi"]),
    duration: kind === "movie" ? faker.number.int({ min: 5_400, max: 9_000 }) : 0,
    releaseDate: `${year}-${faker.number.int({ min: 1, max: 12 }).toString().padStart(2, "0")}-01`,
    countryCode: faker.helpers.arrayElement(["US", "GB", "JP", "KR", "VN"]),
    isPremium: faker.datatype.boolean(),
    isFeatured: true,
    metadata: {},
    categories: genres,
    tags: faker.helpers.arrayElements(
      ["cinematic", "suspense", "hero", "family", "journey", "future", "survival"],
      4
    ),
    seasons,
    comments: Array.from({ length: 24 }, () => {
      const firstName = faker.person.firstName()
      const lastName = faker.person.lastName()

      return {
        id: faker.string.uuid(),
        name: `${firstName} ${lastName}`,
        handle: faker.helpers.slugify(`${firstName}-${lastName}`).toLowerCase(),
        avatarUrl: createArtworkUrl(faker.number.int({ min: 1, max: 10_000 }), true),
        content: faker.lorem.sentences({ min: 1, max: 2 }),
        publishedAt: faker.date.recent({ days: 30 }).toISOString(),
      }
    }),
    channel: {
      id: faker.string.uuid(),
      name: channelName,
      handle: faker.helpers.slugify(channelName).toLowerCase(),
      avatarUrl: createArtworkUrl(seed + 3, true),
    },
  }
}
