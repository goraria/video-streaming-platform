import { faker } from "@faker-js/faker"

import { createArtworkUrl } from "@/utils/artwork"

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

export interface MockVideoItem {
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

const releaseTimes = [
  "15 minutes ago",
  "2 hours ago",
  "Today",
  "Yesterday",
  "3 days ago",
  "1 week ago",
  "2 weeks ago",
  "1 month ago",
] as const

function createDuration(): string {
  const minutes = faker.number.int({ min: 2, max: 58 })
  const seconds = faker.number.int({ min: 0, max: 59 })

  return `${minutes.toString().padStart(2, "0")}:${seconds
    .toString()
    .padStart(2, "0")}`
}

function createShortDuration(): string {
  const seconds = faker.number.int({ min: 10, max: 179 })
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60

  return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`
}

function createVideo(index: number): MockVideoItem {
  const category = faker.helpers.arrayElement(videoCategories)
  const channelName = `${faker.company.name()} Studio`

  return {
    video: {
      id: `video-${index + 1}`,
      thumbnail: createArtworkUrl(index),
      title: faker.book.title(),
      publishedAt: faker.helpers.arrayElement(releaseTimes),
      duration: createDuration(),
      description: faker.lorem.sentences({ min: 1, max: 2 }),
    },
    channel: {
      name: channelName,
      handle: faker.helpers.slugify(channelName).toLowerCase(),
      avatar: createArtworkUrl(index, true),
    },
    category,
    episodes: faker.number.int({ min: 6, max: 48 }),
    year: faker.number.int({ min: 2014, max: 2026 }),
    rating: faker.number.float({ min: 3.8, max: 5, fractionDigits: 1 }),
    featured: index < 6,
  }
}

faker.seed(3031)

export const mockVideos = Array.from({ length: 360 }, (_, index) =>
  createVideo(index)
)

export const mockShorts = Array.from({ length: 20 }, (_, index) => {
  const item = createVideo(360 + index)

  return {
    ...item,
    category: "Shorts" as const,
    video: {
      ...item.video,
      duration: createShortDuration(),
    },
  }
})
