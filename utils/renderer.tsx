import { type PlaylistVisibility } from "@/components/playlist"
import { Lock, Globe, ListVideo } from "@gorth-com/primitive/cores/lucide"
import { cn } from "@gorth-com/primitive/cores/cn"

import { type VideoType } from "@/queries/videos"
import { type SearchResultType } from "@/queries/search"
import {
  Calendar,
  Eye,
  MapPin,
  Music,
  Rocket,
  Newspaper,
  SportShoe,
  Users,
  Video,
} from "@gorth-com/primitive/cores/lucide"

export const channelInfoFields = [
  { key: "url", icon: Globe },
  { key: "location", icon: MapPin },
  { key: "joined", icon: Calendar },
  { key: "subscribers", icon: Users },
  { key: "videos", icon: Video },
  { key: "views", icon: Eye },
] as const

export interface RenderStatusMeta {
  label: string
  className: string
}

export function renderStatusMeta(
  value: string | null | undefined
): RenderStatusMeta {
  switch (value) {
    case "active":
    case "ok":
    case "success":
      return { label: "Active", className: "text-emerald-700 bg-emerald-50" }
    case "pending":
      return { label: "Pending", className: "text-amber-700 bg-amber-50" }
    case "inactive":
    case "disabled":
      return { label: "Inactive", className: "text-slate-700 bg-slate-100" }
    case "error":
    case "failed":
      return { label: "Failed", className: "text-red-700 bg-red-50" }
    default:
      return {
        label: value ? value.replace(/[-_]/g, " ") : "Unknown",
        className: "text-slate-700 bg-slate-100",
      }
  }
}

export const channelTabs = [
  { id: "home", label: "Home" },
  { id: "videos", label: "Videos" },
  { id: "shorts", label: "Shorts" },
  { id: "playlists", label: "Playlists" },
  { id: "community", label: "Community" },
  { id: "about", label: "About" },
]

export const playlistVisibilityOptions = [
  { label: "Private", value: "private" },
  { label: "Unlisted", value: "unlisted" },
  { label: "Public", value: "public" },
] as const

export const videoFeedFilters: Array<{ label: string; value?: VideoType }> = [
  { label: "All" },
  { label: "Videos", value: "video" },
  { label: "Shorts", value: "short" },
  { label: "Movies", value: "movie" },
  { label: "Episodes", value: "episode" },
]

export const videoSearchFilters: Array<{
  label: string
  value: SearchResultType | "all"
}> = [
  { label: "All", value: "all" },
  { label: "Videos", value: "video" },
  { label: "Shorts", value: "short" },
  { label: "Movies", value: "movie" },
  { label: "Series", value: "series" },
  { label: "Episodes", value: "episode" },
  { label: "Trailers", value: "trailer" },
]

export const exploreCategoryDetails = [
  {
    slug: "music",
    name: "Music",
    icon: Music,
    description: "Tracks, live sessions, and long-play performances.",
  },
  {
    slug: "gaming",
    name: "Gaming",
    icon: Rocket,
    description: "Gameplay, tournaments, and creator highlights.",
  },
  {
    slug: "news",
    name: "News",
    icon: Newspaper,
    description: "Technology, world news, and editorial explainers.",
  },
  {
    slug: "sport",
    name: "Sports",
    icon: SportShoe,
    description: "Highlights, match analysis, and training videos.",
  },
]

export const overviewTrafficChartConfig = {
  visitors: {
    label: "Visitors",
  },
  desktop: {
    label: "Desktop",
    color: "var(--primary)",
  },
  mobile: {
    label: "Mobile",
    color: "var(--primary)",
  },
} as const;

export const overviewDocumentChartConfig = {
  desktop: {
    label: "Desktop",
    color: "var(--primary)",
  },
  mobile: {
    label: "Mobile",
    color: "var(--primary)",
  },
} as const;

export const overviewReviewerOptions = ["Eddie Lake", "Jamik Tashpulatov"].map(
  (value) => ({
    label: value,
    value,
  }),
);

export const overviewVisitorRangeOptions = [
  { value: "90d", label: "Last 3 months" },
  { value: "30d", label: "Last 30 days" },
  { value: "7d", label: "Last 7 days" },
];

export const overviewViewOptions = [
  { label: "Outline", value: "outline" },
  { label: "Past Performance", value: "past-performance" },
  { label: "Key Personnel", value: "key-personnel" },
  { label: "Focus Documents", value: "focus-documents" },
];

export const overviewDocumentTypeOptions = [
  { label: "Table of Contents", value: "Table of Contents" },
  { label: "Executive Summary", value: "Executive Summary" },
  {
    label: "Technical Approach",
    value: "Technical Approach",
  },
  { label: "Design", value: "Design" },
  { label: "Capabilities", value: "Capabilities" },
  { label: "Focus Documents", value: "Focus Documents" },
  { label: "Narrative", value: "Narrative" },
  { label: "Cover Page", value: "Cover Page" },
];

export const overviewDocumentStatusOptions = [
  { label: "Done", value: "Done" },
  { label: "In Progress", value: "In Progress" },
  { label: "Not Started", value: "Not Started" },
];

export const overviewDocumentReviewerOptions = [
  { label: "Eddie Lake", value: "Eddie Lake" },
  { label: "Jamik Tashpulatov", value: "Jamik Tashpulatov" },
  { label: "Emily Whalen", value: "Emily Whalen" },
];

export function PlaylistVisibilityIcon({
  visibility,
  className,
}: {
  visibility: PlaylistVisibility
  className?: string
}) {
  if (visibility === "Private") {
    return <Lock className={cn("size-3.5", className)} />
  }

  if (visibility === "Public") {
    return <Globe className={cn("size-3.5", className)} />
  }

  return <ListVideo className={cn("size-3.5", className)} />
}

export const exploreCategoryCards = [
  {
    slug: "music",
    name: "Music",
    description: "Trending tracks, live sessions, and long-play playlists.",
    icon: Music,
    featured: "Coding Session Beats - 24/7 Relaxing Lo-Fi Chill",
  },
  {
    slug: "gaming",
    name: "Gaming",
    description: "Gameplay, tournaments, reviews, and creator highlights.",
    icon: Rocket,
    featured: "Next-Gen Engine Open World Gameplay walkthrough",
  },
  {
    slug: "news",
    name: "News",
    description: "Tech updates, global events, and editorial explainers.",
    icon: Newspaper,
    featured: "Global Technology Summit 2026 Keynote & AI Releases",
  },
  {
    slug: "sport",
    name: "Sports",
    description: "Highlights, match analysis, and training content.",
    icon: SportShoe,
    featured: "Championship Finals Highlights - Epic last minute goals",
  },
]
