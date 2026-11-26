export const videoCategories = [
  "Series",
  "Movies",
  "Videos",
  "Shorts",
  "Kids",
  "Animation",
  "Documentary",
  "Music",
] as const

export type VideoCategory = (typeof videoCategories)[number]

export interface CatalogCardItem {
  video: {
    id: string
    thumbnail: string
    title: string
    publishedAt: string
    duration: string
    description: string
  }
  channel: {
    name: string
    handle: string
    avatar: string
  }
  category: VideoCategory
  episodes: number
  year: number
  rating: number
  featured: boolean
}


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
