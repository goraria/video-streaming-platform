import type { Metadata } from "next"

import { Home } from "@/features/shared/home"
import { mockVideos } from "@/utils/video-faker"

export const metadata: Metadata = {
  title: "Watch movies, series and videos",
  description:
    "Discover movies, series, short videos, kids content and creator videos.",
}

export default function Page() {
  return <Home videos={mockVideos} />
}
