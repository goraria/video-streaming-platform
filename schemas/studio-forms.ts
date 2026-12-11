import { z } from "@gorth-com/structure/cores/zod"

const requiredText = z.string().trim().min(1)
const file = z
  .file()
  .nullable()
  .refine((file) => Boolean(file?.size), "Choose a file.")
const whole = (min: number, max = Number.MAX_SAFE_INTEGER) =>
  z
    .string()
    .refine(
      (value) =>
        /^\d+$/.test(value) && Number(value) >= min && Number(value) <= max,
      `Enter a whole number between ${min} and ${max}.`
    )

export const studioFormSchemas = {
  channel: z.object({
    name: requiredText,
    handle: z.string().regex(/^[a-z0-9][a-z0-9-]{2,49}$/),
  }),
  draft: z.object({
    channel: requiredText,
    title: requiredText,
    type: z.enum(["video", "short", "movie", "episode"]),
  }),
  hls: z.object({
    hlsUrl: z.union([z.literal(""), z.url({ protocol: /^https$/ })]),
    hlsDuration: whole(1, 7200),
  }),
  metadata: z.object({ title: requiredText, description: z.string() }),
  upload: z.object({ bucket: requiredText, file }),
  schedule: z.object({
    at: z
      .string()
      .refine(
        (value) => Number.isFinite(Date.parse(value)),
        "Choose a publication time."
      ),
  }),
  captions: z.object({
    language: requiredText,
    label: requiredText,
    caption: file,
  }),
  access: z.object({
    channel: requiredText,
    user: z.guid(),
    role: z.enum(["viewer", "editor", "admin", "remove"]),
  }),
  series: z.object({ channel: requiredText, title: requiredText }),
  episode: z.object({
    series: requiredText,
    video: requiredText,
    season: whole(1),
    number: whole(1),
  }),
}
