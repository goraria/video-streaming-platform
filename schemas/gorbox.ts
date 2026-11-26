import { z } from "@gorth-com/structure/cores/zod"
import { captionEnd } from "@/utils/video-caption"
export const uuidSchema = z.uuid()
export const hlsInput = z
  .object({
    url: z.url().max(8192).optional(),
    duration: z.number().int().positive().max(7200),
    version: z.number().int().positive(),
  })
  .strict()
export const videoAccessInput = z
  .object({
    resourceId: z.uuid(),
    resourceType: z.enum(["video", "channel"]),
    action: z.enum(["read", "comment", "share", "interact"]).default("read"),
  })
  .strict()
export const commentPageInput = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).max(10000).default(0),
  parentId: z.uuid().optional(),
})
export const playbackQoeInput = z
  .object({
    startupMs: z.number().finite().min(0).max(600000),
    rebufferMs: z.number().finite().min(0).max(21600000),
    errors: z.number().int().min(0).max(100),
  })
  .strict()
export const channelInput = z
  .object({
    name: z.string().trim().min(1).max(150),
    handle: z.string().regex(/^[a-z0-9][a-z0-9-]{2,49}$/),
    description: z.string().max(5000).default(""),
  })
  .strict()
export const videoInput = z
  .object({
    channelId: z.uuid(),
    title: z.string().trim().min(1).max(300),
    description: z.string().max(20000).default(""),
    type: z
      .enum(["video", "short", "movie", "episode", "trailer", "extra"])
      .default("video"),
    languageCode: z
      .string()
      .regex(/^[a-z]{2,3}(?:-[A-Za-z]{2,4})?$/)
      .default("vi"),
    ageRating: z.enum(["all", "13+", "16+", "18+"]).default("all"),
  })
  .strict()
export const videoEditInput = z
  .object({
    title: videoInput.shape.title.optional(),
    description: videoInput.shape.description.removeDefault().optional(),
    type: videoInput.shape.type.removeDefault().optional(),
    languageCode: videoInput.shape.languageCode.removeDefault().optional(),
    ageRating: videoInput.shape.ageRating.removeDefault().optional(),
    version: z.number().int().positive(),
  })
  .strict()
export const publishInput = z
  .object({
    visibility: z.enum(["draft", "private", "unlisted", "public", "scheduled"]),
    scheduledAt: z.iso.datetime().optional(),
    version: z.number().int().positive(),
  })
  .strict()
  .superRefine((v, c) => {
    if (
      v.visibility === "scheduled" &&
      (!v.scheduledAt || Date.parse(v.scheduledAt) <= Date.now())
    )
      c.addIssue({ code: "custom", message: "future_schedule_required" })
  })
export const attachInput = z
  .object({ assetId: z.uuid(), version: z.number().int().positive() })
  .strict()
export const pageInput = z.object({
  limit: z.coerce.number().int().min(1).max(48).default(24),
  offset: z.coerce.number().int().min(0).max(10000).default(0),
  type: z
    .enum(["video", "short", "movie", "episode", "trailer", "extra"])
    .optional(),
  q: z.string().trim().max(200).default(""),
  language: z.string().max(16).optional(),
  channel: z.string().max(50).optional(),
  category: z.string().max(128).optional(),
  family: z.enum(["true", "false"]).optional(),
})
export const heartbeatInput = z
  .object({
    position: z.number().finite().min(0).max(7200),
    playing: z.boolean(),
    sequence: z.number().int().nonnegative(),
  })
  .strict()
export const playlistInput = z
  .object({
    name: z.string().trim().min(1).max(150),
    description: z.string().max(5000).default(""),
    visibility: z.enum(["private", "unlisted", "public"]).default("private"),
  })
  .strict()
export const captionInput = z
  .object({
    language: z.string().regex(/^[a-z]{2,3}(?:-[A-Za-z]{2,4})?$/),
    label: z.string().trim().min(1).max(80),
    vtt: z.string().max(500000),
  })
  .strict()
  .superRefine((v, c) => {
    try {
      captionEnd(v.vtt)
    } catch {
      c.addIssue({ code: "custom", message: "invalid_caption_timing" })
    }
    if (
      !/^\uFEFF?WEBVTT(?:[ \t][^\r\n]*)?(?:\r?\n|$)/.test(v.vtt) ||
      /<(?:script|iframe|object)|-->.*-->/i.test(v.vtt)
    )
      c.addIssue({ code: "custom", message: "invalid_webvtt" })
  })
export const mediaDeliveryResult = z.object({
  url: z
    .url()
    .max(8192)
    .refine((raw) => {
      const url = new URL(raw)
      return (
        url.protocol === "https:" && !url.username && !url.password && !url.hash
      )
    }),
  expiresIn: z.number().int().min(1).max(120),
  contentType: z.enum(["video/mp4", "image/webp"]),
})
