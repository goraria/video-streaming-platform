"use client"


import {
  createMutation,
  createQuery,
  defineMutation,
  defineQuery,
  type HttpMethod,
} from "@/utils/fetcher"
import { useAuth } from "@/hooks/use-auth"
import { savedVideosQueryKey } from "@/queries/saved-videos"

export interface VideoInteractionSummary {
  resource: { id: string } | null
  reactions: Array<{ type: string; count: number }>
  rating: {
    resourceId: string | null
    ratingCount: number
    averageRating: string
    distribution: Record<string, number>
  }
}

export interface VideoInteractionState {
  followed: { notificationLevel: string } | null
  subscribed: { notificationLevel: string } | null
  saves: Array<"bookmark" | "favorite">
  reaction: string | null
  rating: number | null
}

export interface VideoComment {
  id: string
  resourceId: string
  rootId: string | null
  parentId: string | null
  content: string
  reactionCount: number
  replyCount: number
  createdAt: string
  updatedAt: string
  author: {
    id: string
    name: string
    username: string | null
    image: string | null
  }
}

export interface VideoCommentsResponse {
  data: VideoComment[]
  pagination: {
    limit: number
    offset: number
    total: number
    hasMore: boolean
  }
}

export interface VideoInteractionMutation {
  resourceId: string
  resourceType: string
  action:
    | "reaction"
    | "vote"
    | "bookmark"
    | "rating"
    | "follow"
    | "subscribe"
    | "share"
    | "report"
  method: Extract<HttpMethod, "POST" | "PUT" | "DELETE">
  body?: unknown
}

export interface VideoCommentMutation {
  videoId: string
  commentId?: string
  action: "create" | "update" | "delete" | "react" | "remove-reaction"
  body?: unknown
}

export const videoInteractionQueryKey = ["video-interactions"] as const
export const videoCommentsQueryKey = ["video-comments"] as const

function getResourcePath(action: string, resourceType: string) {
  return `/external/resource/${action}/${encodeURIComponent(resourceType)}`
}

const interactionSummaryService = defineQuery<
  VideoInteractionSummary,
  { videoId: string | null; actor: string }
>({
  queryKey: ({ videoId, actor }) =>
    [...videoInteractionQueryKey, videoId, actor] as const,
  query: ({ videoId }) => ({
    url: "/external/resource/view/video/" + videoId + "/summary",
    method: "GET",
    auth: false,
  }),
  queryOptions: ({ videoId }) => ({
    enabled: Boolean(videoId),
    staleTime: 15_000,
  }),
})

const myInteractionStateService = defineQuery<
  VideoInteractionState,
  {
    resourceId: string | null
    resourceType: string
    enabled: boolean
    actor: string
  }
>({
  queryKey: ({ resourceId, resourceType, actor }) =>
    [
      ...videoInteractionQueryKey,
      "me",
      resourceType,
      resourceId,
      actor,
    ] as const,
  query: ({ resourceId, resourceType }) => ({
    url: getResourcePath("state", resourceType),
    method: "GET",
    query: { id: resourceId },
  }),
  queryOptions: ({ resourceId, enabled }) => ({
    enabled: enabled && Boolean(resourceId),
    retry: false,
    staleTime: 15_000,
  }),
})

const commentsService = defineQuery<
  VideoCommentsResponse,
  { videoId: string | null; actor: string }
>({
  queryKey: ({ videoId, actor }) =>
    [...videoCommentsQueryKey, videoId, actor] as const,
  query: ({ videoId }) => ({
    url: "/external/resource/view/video/" + videoId + "/comment",
    method: "GET",
    auth: false,
    unwrapData: false,
    query: { limit: 50, offset: 0 },
  }),
  queryOptions: ({ videoId }) => ({
    enabled: Boolean(videoId),
    staleTime: 10_000,
  }),
})

const interactionMutationService = defineMutation<
  unknown,
  VideoInteractionMutation
>({
  query: ({ resourceId, resourceType, action, method, body }) => {
    const routeAction = action === "reaction" ? "react" : action
    return {
      url: getResourcePath(routeAction, resourceType),
      method,
      body,
      query: {
        id: resourceId,
        ...(action === "bookmark" ? { list: "bookmark" } : {}),
      },
      toast: { error: (error) => error.message },
    }
  },
  invalidates: (_data, { resourceId, resourceType, action }) => [
    [...videoInteractionQueryKey, resourceId],
    [...videoInteractionQueryKey, "me", resourceType, resourceId],
    ...(action === "bookmark" ? [savedVideosQueryKey] : []),
  ],
})

const commentMutationService = defineMutation<unknown, VideoCommentMutation>({
  query: ({ videoId, commentId, action, body }) => {
    if (action === "create") {
      return {
        url: getResourcePath("comment", "video"),
        method: "POST",
        body,
        query: { id: videoId },
      }
    }

    const isReaction = action === "react" || action === "remove-reaction"
    return {
      url: isReaction
        ? "/external/resource/react/comment"
        : getResourcePath("comment", "video"),
      method:
        action === "update"
          ? "PATCH"
          : action === "delete" || action === "remove-reaction"
            ? "DELETE"
            : "PUT",
      body,
      query: isReaction
        ? { id: commentId }
        : { id: videoId, comment: commentId },
      toast: { error: (error) => error.message },
    }
  },
  invalidates: (_data, { videoId }) => [[...videoCommentsQueryKey, videoId]],
})

const useVideoInteractionSummary = createQuery(interactionSummaryService)
const useMyVideoInteractionState = createQuery(myInteractionStateService)
const useVideoComments = createQuery(commentsService)
export function useVideoInteractionSummaryQuery(videoId: string | null) {
  const auth = useAuth()
  return useVideoInteractionSummary({
    videoId,
    actor: auth.account?.id ?? "guest",
  })
}
export function useVideoCommentsQuery(videoId: string | null) {
  const auth = useAuth()
  return useVideoComments({ videoId, actor: auth.account?.id ?? "guest" })
}
export function useMyVideoInteractionStateQuery(input: {
  resourceId: string | null
  resourceType: string
  enabled: boolean
}) {
  const auth = useAuth()
  return useMyVideoInteractionState({
    ...input,
    actor: auth.account?.id ?? "guest",
  })
}
export const useVideoInteractionMutation = createMutation(
  interactionMutationService
)
export const useVideoCommentMutation = createMutation(
  commentMutationService
)
