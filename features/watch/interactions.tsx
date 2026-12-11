"use client"

import { useEffect, useMemo, useState } from "react"
import { Button } from "@gorth-com/primitive/custom/button"
import {
  Bookmark,
  Flag,
  Share,
  ThumbsDown,
  ThumbsUp,
} from "@gorth-com/primitive/cores/lucide"

import { AuthRequiredDialog } from "@/components/auth-required-dialog"
import { SubscribeButton } from "@/components/button"
import { CommentBlock, type CommentBlockItem } from "@/components/comment-block"
import { NavIdentity } from "@gorth-com/primitive/dashboard/nav-user"
import { useAuth } from "@/hooks/use-auth"
import type { Channel } from "@/modules/utils/interface"
import { useMyChannelQuery } from "@/queries/channels"
import {
  useMyVideoInteractionStateQuery,
  useVideoCommentMutation,
  useVideoCommentsQuery,
  useVideoInteractionMutation,
  useVideoInteractionSummaryQuery,
} from "@/queries/resource-interactions"

interface VideoInteractionActionsProps {
  videoId: string
  channel: Channel
}

function countFor(
  rows: Array<{ type: string; count: number }> | undefined,
  type: string
) {
  return Number(rows?.find((row) => row.type === type)?.count ?? 0)
}

function getCurrentPath() {
  return `${window.location.pathname}${window.location.search}`
}

export function VideoInteractionActions({
  videoId,
  channel,
}: VideoInteractionActionsProps) {
  const auth = useAuth()
  const myChannel = useMyChannelQuery({
    enabled: !auth.loading && auth.authenticated,
    userId: auth.account?.id,
  })
  const isChannelOwner = Boolean(
    auth.authenticated && channel.id && myChannel.data?.id === channel.id
  )
  const authenticationResolved = !auth.loading
  const ownershipResolved =
    authenticationResolved &&
    (!auth.authenticated || myChannel.isFetched || myChannel.isError)
  const showAudienceActions =
    !auth.authenticated || (ownershipResolved && !isChannelOwner)
  const videoStateEnabled = auth.authenticated
  const channelStateEnabled =
    auth.authenticated && ownershipResolved && !isChannelOwner
  const summary = useVideoInteractionSummaryQuery(videoId)
  const videoState = useMyVideoInteractionStateQuery({
    resourceId: videoId,
    resourceType: "video",
    enabled: videoStateEnabled,
  })
  const channelState = useMyVideoInteractionStateQuery({
    resourceId: channel.id ?? null,
    resourceType: "channel",
    enabled: channelStateEnabled,
  })
  const [mutateInteraction, interactionMutation] = useVideoInteractionMutation()
  const [authDialogOpen, setAuthDialogOpen] = useState(false)
  const [returnTo, setReturnTo] = useState("/watch")
  const summaryData = summary.data
  const refetchSummary = summary.refetch

  const reactionCounts = useMemo(
    () => ({
      like: countFor(summaryData?.reactions, "like"),
      dislike: countFor(summaryData?.reactions, "dislike"),
    }),
    [summaryData?.reactions]
  )

  useEffect(() => {
    if (videoState.data && !summaryData?.resource) void refetchSummary()
  }, [videoState.data, summaryData?.resource, refetchSummary])

  function requireAccount() {
    if (auth.authenticated) return true
    setReturnTo(getCurrentPath())
    setAuthDialogOpen(true)
    return false
  }

  async function runInteraction(
    action: "reaction" | "bookmark" | "subscribe" | "share" | "report",
    method: "POST" | "PUT" | "DELETE",
    body?: unknown,
    resourceType = "video",
    resourceId = videoId
  ) {
    if (!requireAccount()) return
    await mutateInteraction({
      resourceId,
      resourceType,
      action,
      method,
      body,
    }).unwrap()
  }

  function shareVideo() {
    if (!requireAccount()) return
    void mutateInteraction({
      resourceId: videoId,
      resourceType: "video",
      action: "share",
      method: "POST",
      body: { channel: "link", destination: window.location.href },
    })
      .unwrap()
      .then(() => navigator.clipboard?.writeText(window.location.href))
      .catch(() => undefined)
  }

  function reportVideo() {
    if (!requireAccount()) return
    const reason = window.prompt("Reason for reporting this video?")?.trim()
    if (!reason) return
    void runInteraction("report", "POST", { reason }).catch(() => undefined)
  }

  const selectedReaction = videoState.data?.reaction
  const isBookmarked = videoState.data?.saves.includes("bookmark") ?? false
  const isSubscribed = Boolean(channelState.data?.subscribed)
  const isPending = interactionMutation.isLoading
  const summaryResolved = summary.isFetched || summary.isError
  const videoStateResolved =
    !videoStateEnabled || videoState.isFetched || videoState.isError
  const channelStateResolved =
    !channelStateEnabled ||
    !channel.id ||
    channelState.isFetched ||
    channelState.isError
  const actionsReady =
    authenticationResolved &&
    ownershipResolved &&
    summaryResolved &&
    videoStateResolved &&
    channelStateResolved
  const channelName = channel.name || "Gorth Studio"
  const channelHandle = channel.handle || "gorth-studio"

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <NavIdentity
            user={{ name: channelName, avatar: channel.avatar }}
            description={`@${channelHandle}`}
            url={`/channel/${channelHandle}`}
            hover
          />
          {actionsReady && showAudienceActions && channel.id ? (
            <SubscribeButton
              className="shrink-0"
              isSubscribed={isSubscribed}
              disabled={isPending}
              onSubscribe={() =>
                runInteraction(
                  "subscribe",
                  "PUT",
                  {
                    notificationLevel:
                      channelState.data?.subscribed?.notificationLevel ?? "all",
                  },
                  "channel",
                  channel.id
                )
              }
              onUnsubscribe={() =>
                runInteraction(
                  "subscribe",
                  "DELETE",
                  undefined,
                  "channel",
                  channel.id
                )
              }
              onNotificationChange={(notificationLevel) =>
                runInteraction(
                  "subscribe",
                  "PUT",
                  { notificationLevel },
                  "channel",
                  channel.id
                )
              }
            />
          ) : null}
        </div>

        {actionsReady ? (
          <div className="flex flex-wrap items-center gap-2 lg:justify-end">
            {showAudienceActions ? (
              <>
                <Button
                  variant={selectedReaction === "like" ? "default" : "outline"}
                  disabled={isPending}
                  onClick={() => {
                    void runInteraction("reaction", "PUT", {
                      type: "like",
                    }).catch(() => undefined)
                  }}
                >
                  <ThumbsUp className="size-4" /> {reactionCounts.like}
                </Button>
                <Button
                  variant={
                    selectedReaction === "dislike" ? "default" : "outline"
                  }
                  disabled={isPending}
                  onClick={() => {
                    void runInteraction("reaction", "PUT", {
                      type: "dislike",
                    }).catch(() => undefined)
                  }}
                >
                  <ThumbsDown className="size-4" /> {reactionCounts.dislike}
                </Button>
              </>
            ) : null}
            <Button
              variant={isBookmarked ? "default" : "outline"}
              disabled={isPending}
              onClick={() => {
                void runInteraction(
                  "bookmark",
                  isBookmarked ? "DELETE" : "PUT",
                  {}
                ).catch(() => undefined)
              }}
            >
              <Bookmark className="size-4" /> {isBookmarked ? "Saved" : "Save"}
            </Button>
            <Button variant="outline" disabled={isPending} onClick={shareVideo}>
              <Share className="size-4" /> Share
            </Button>
            <Button
              variant="outline"
              disabled={isPending}
              onClick={reportVideo}
            >
              <Flag className="size-4" /> Report
            </Button>
          </div>
        ) : null}
      </div>

      <AuthRequiredDialog
        open={authDialogOpen}
        onOpenChange={setAuthDialogOpen}
        returnTo={returnTo}
      />
    </>
  )
}

export function VideoComments({ videoId }: { videoId: string }) {
  const auth = useAuth()
  const comments = useVideoCommentsQuery(videoId)
  const [mutateComment, commentMutation] = useVideoCommentMutation()
  const [comment, setComment] = useState("")
  const [authDialogOpen, setAuthDialogOpen] = useState(false)
  const [returnTo, setReturnTo] = useState("/watch")

  const items = useMemo<CommentBlockItem[]>(
    () =>
      (comments.data?.data ?? []).map((item) => ({
        id: item.id,
        name: item.author.name || item.author.username || "Gorth user",
        handle: item.author.username,
        avatarUrl: item.author.image,
        content: item.content,
        reactionCount: item.reactionCount,
        replyCount: item.replyCount,
        owned: auth.account?.id === item.author.id,
      })),
    [auth.account?.id, comments.data?.data]
  )

  function requireAccount() {
    if (auth.authenticated) return true
    setReturnTo(getCurrentPath())
    setAuthDialogOpen(true)
    return false
  }

  async function submitComment() {
    if (!comment.trim() || !requireAccount()) return
    try {
      await mutateComment({
        videoId,
        action: "create",
        body: { content: comment.trim() },
      }).unwrap()
      setComment("")
    } catch {
      // The shared caller displays the API error.
    }
  }

  function reactToComment(item: CommentBlockItem) {
    if (!requireAccount()) return
    void mutateComment({
      videoId,
      commentId: item.id,
      action: "react",
      body: { type: "like" },
    })
      .unwrap()
      .catch(() => undefined)
  }

  function replyToComment(item: CommentBlockItem) {
    if (!requireAccount()) return
    const content = window.prompt("Reply")?.trim()
    if (!content) return
    void mutateComment({
      videoId,
      action: "create",
      body: { content, parentId: item.id },
    })
      .unwrap()
      .catch(() => undefined)
  }

  function editComment(item: CommentBlockItem) {
    if (!requireAccount()) return
    const content = window.prompt("Edit comment", item.content)?.trim()
    if (!content) return
    void mutateComment({
      videoId,
      commentId: item.id,
      action: "update",
      body: { content },
    })
      .unwrap()
      .catch(() => undefined)
  }

  function deleteComment(item: CommentBlockItem) {
    if (!requireAccount() || !window.confirm("Delete this comment?")) return
    void mutateComment({
      videoId,
      commentId: item.id,
      action: "delete",
    })
      .unwrap()
      .catch(() => undefined)
  }

  return (
    <>
      <CommentBlock
        items={items}
        total={comments.data?.pagination.total ?? 0}
        value={comment}
        loading={comments.isLoading}
        submitting={commentMutation.isLoading}
        showComposer={auth.authenticated}
        placeholder="Add a comment"
        onValueChange={setComment}
        onSubmit={submitComment}
        onCommentRequest={auth.authenticated ? undefined : requireAccount}
        onLike={reactToComment}
        onReply={replyToComment}
        onEdit={editComment}
        onDelete={deleteComment}
      />

      <AuthRequiredDialog
        open={authDialogOpen}
        onOpenChange={setAuthDialogOpen}
        returnTo={returnTo}
      />
    </>
  )
}
