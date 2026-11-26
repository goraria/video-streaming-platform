import { z } from "@gorth-com/structure/cores/zod"

const playbackSecondsSchema = z.number().finite().min(0).max(86_400)

export const videoPlaybackSchema = z.object({
  sessionId: z.string().uuid(),
  positionSeconds: playbackSecondsSchema,
  watchedSeconds: playbackSecondsSchema,
  durationSeconds: playbackSecondsSchema.nullable(),
})

export type VideoPlaybackInput = z.infer<typeof videoPlaybackSchema>
