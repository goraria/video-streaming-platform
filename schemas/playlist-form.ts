import { z } from "@gorth-com/structure/cores/zod"

export function playlistEditorFormSchema(creating: boolean) {
  return z.object({
    name: creating
      ? z.string().trim().min(1, "Enter a playlist name.")
      : z.string(),
    visibility: z.enum(["private", "unlisted", "public"]),
    ids: z.string(),
  })
}

export type PlaylistEditorValues = z.input<
  ReturnType<typeof playlistEditorFormSchema>
>
