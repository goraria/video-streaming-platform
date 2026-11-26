"use client"

import { type FormEvent, useState } from "react"
import { Button } from "@gorth-com/primitive/custom/button"
import {
  Heart,
  MessageCircle,
  Pencil,
  Trash2,
} from "@gorth-com/primitive/cores/lucide"
import { Textarea } from "@gorth-com/primitive/default/textarea"

import { NavIdentity } from "@gorth-com/primitive/dashboard/nav-user"

export interface CommentBlockItem {
  id: string
  name: string
  handle?: string | null
  avatarUrl?: string | null
  content: string
  publishedAt?: string | null
  reactionCount?: number
  replyCount?: number
  owned?: boolean
}

interface CommentBlockProps {
  items: CommentBlockItem[]
  total?: number
  value: string
  loading?: boolean
  submitting?: boolean
  showTitle?: boolean
  showComposer?: boolean
  placeholder?: string
  onValueChange: (value: string) => void
  onSubmit?: () => void | Promise<void>
  onCommentRequest?: () => void
  onLike?: (item: CommentBlockItem) => void
  onReply?: (item: CommentBlockItem) => void
  onEdit?: (item: CommentBlockItem) => void
  onDelete?: (item: CommentBlockItem) => void
}

const pageSize = 8

export function CommentBlock({
  items,
  total = items.length,
  value,
  loading = false,
  submitting = false,
  showTitle = true,
  showComposer = true,
  placeholder = "Write a comment...",
  onValueChange,
  onSubmit,
  onCommentRequest,
  onLike,
  onReply,
  onEdit,
  onDelete,
}: CommentBlockProps) {
  const [visibleCount, setVisibleCount] = useState(pageSize)
  const visibleItems = items.slice(0, visibleCount)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!value.trim() || !onSubmit) return
    void onSubmit()
  }

  return (
    <div className="flex flex-col gap-4">
      <form className="flex flex-col gap-2" onSubmit={submit}>
        {showComposer ? (
          <Textarea
            value={value}
            onChange={(event) => onValueChange(event.target.value)}
            placeholder={placeholder}
            aria-label="Write a comment"
            className="min-h-24 resize-y"
            maxLength={10_000}
          />
        ) : null}
        {onSubmit || onCommentRequest || showTitle ? (
          <div className="flex items-center justify-between gap-3">
            {showComposer && onSubmit ? (
              <Button type="submit" disabled={submitting || !value.trim()}>
                Comment
              </Button>
            ) : onCommentRequest ? (
              <Button type="button" onClick={onCommentRequest}>
                Comment
              </Button>
            ) : (
              <span />
            )}
            {showTitle ? (
              <span className="text-sm font-medium text-muted-foreground">
                {total} comments
              </span>
            ) : null}
          </div>
        ) : null}
      </form>

      <div className="flex flex-col">
        {visibleItems.map((item) => (
          <article
            key={item.id}
            className="flex flex-col gap-2 border-b py-4 first:pt-0 last:border-b-0"
          >
            <div className="flex items-center justify-between gap-3">
              <NavIdentity
                user={{ name: item.name, avatar: item.avatarUrl }}
                description={item.handle ? `@${item.handle}` : null}
                url={item.handle ? `/channel/${item.handle}` : undefined}
                hover
              />
              {item.publishedAt ? (
                <span className="shrink-0 text-xs text-muted-foreground">
                  {item.publishedAt}
                </span>
              ) : null}
            </div>
            <div className="min-w-0 pl-11">
              <p className="text-sm leading-6 whitespace-pre-wrap text-muted-foreground">
                {item.content}
              </p>
              {onLike || onReply || (item.owned && (onEdit || onDelete)) ? (
                <div className="mt-2 flex flex-wrap items-center gap-1">
                  {onLike ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label="Like comment"
                      onClick={() => onLike(item)}
                    >
                      <Heart className="size-4" />
                      {item.reactionCount ?? 0}
                    </Button>
                  ) : null}
                  {onReply ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label="Reply to comment"
                      onClick={() => onReply(item)}
                    >
                      <MessageCircle className="size-4" />
                      {item.replyCount ?? 0}
                    </Button>
                  ) : null}
                  {item.owned && onEdit ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Edit comment"
                      onClick={() => onEdit(item)}
                    >
                      <Pencil className="size-4" />
                    </Button>
                  ) : null}
                  {item.owned && onDelete ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Delete comment"
                      onClick={() => onDelete(item)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </div>
          </article>
        ))}
        {!loading && !items.length ? (
          <p className="py-4 text-sm text-muted-foreground">No comments yet.</p>
        ) : null}
      </div>

      {items.length ? (
        <div className="flex items-center justify-center gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={visibleCount <= pageSize}
            onClick={() => setVisibleCount(pageSize)}
          >
            Hide comments
          </Button>
          <Button
            type="button"
            disabled={visibleCount >= items.length}
            onClick={() =>
              setVisibleCount((current) =>
                Math.min(current + pageSize, items.length)
              )
            }
          >
            Show more comments
          </Button>
        </div>
      ) : null}
    </div>
  )
}
