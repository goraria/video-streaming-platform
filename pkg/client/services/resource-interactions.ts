"use client"

/* eslint-disable react-hooks/rules-of-hooks -- Service definitions build hooks without executing them. */

import {
  createMutationService,
  createQueryService,
  useMutation,
  useQuery,
  type HttpMethod,
} from "@/utils/caller"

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
  return `/resource/${action}/${encodeURIComponent(resourceType)}`
}

const interactionSummaryService = useQuery<
  VideoInteractionSummary,
  string | null
>({
  queryKey: (videoId) => [...videoInteractionQueryKey, videoId] as const,
  query: (videoId) => ({
    url: getResourcePath("summary", "video"),
    method: "GET",
    auth: false,
    params: { id: videoId },
  }),
  queryOptions: (videoId) => ({ enabled: Boolean(videoId), staleTime: 15_000 }),
})

const myInteractionStateService = useQuery<
  VideoInteractionState,
  { resourceId: string | null; resourceType: string; enabled: boolean }
>({
  queryKey: ({ resourceId, resourceType }) =>
    [...videoInteractionQueryKey, "me", resourceType, resourceId] as const,
  query: ({ resourceId, resourceType }) => ({
    url: getResourcePath("state", resourceType),
    method: "GET",
    params: { id: resourceId },
  }),
  queryOptions: ({ resourceId, enabled }) => ({
    enabled: enabled && Boolean(resourceId),
    retry: false,
    staleTime: 15_000,
  }),
})

const commentsService = useQuery<VideoCommentsResponse, string | null>({
  queryKey: (videoId) => [...videoCommentsQueryKey, videoId] as const,
  query: (videoId) => ({
    url: getResourcePath("comment", "video"),
    method: "GET",
    auth: false,
    unwrapData: false,
    params: { id: videoId, limit: 50, offset: 0 },
  }),
  queryOptions: (videoId) => ({ enabled: Boolean(videoId), staleTime: 10_000 }),
})

const interactionMutationService = useMutation<
  unknown,
  VideoInteractionMutation
>({
  query: ({ resourceId, resourceType, action, method, body }) => {
    const routeAction = action === "reaction" ? "react" : action
    return {
      url: getResourcePath(routeAction, resourceType),
      method,
      body,
      params: {
        id: resourceId,
        ...(action === "bookmark" ? { list: "bookmark" } : {}),
      },
      toast: { error: (error) => error.message },
    }
  },
  invalidates: (_data, { resourceId, resourceType }) => [
    [...videoInteractionQueryKey, resourceId],
    [...videoInteractionQueryKey, "me", resourceType, resourceId],
  ],
})

const commentMutationService = useMutation<unknown, VideoCommentMutation>({
  query: ({ videoId, commentId, action, body }) => {
    if (action === "create") {
      return {
        url: getResourcePath("comment", "video"),
        method: "POST",
        body,
        params: { id: videoId },
      }
    }

    const isReaction = action === "react" || action === "remove-reaction"
    return {
      url: isReaction
        ? "/resource/react/comment"
        : getResourcePath("comment", "video"),
      method:
        action === "update"
          ? "PATCH"
          : action === "delete" || action === "remove-reaction"
            ? "DELETE"
            : "PUT",
      body,
      params: isReaction
        ? { id: commentId }
        : { id: videoId, comment: commentId },
      toast: { error: (error) => error.message },
    }
  },
  invalidates: (_data, { videoId }) => [[...videoCommentsQueryKey, videoId]],
})

export const useVideoInteractionSummaryQuery = createQueryService(interactionSummaryService)
export const useMyVideoInteractionStateQuery = createQueryService(myInteractionStateService)
export const useVideoCommentsQuery = createQueryService(commentsService)
export const useVideoInteractionMutation = createMutationService(interactionMutationService)
export const useVideoCommentMutation = createMutationService(commentMutationService)
