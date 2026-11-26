import { expect, it } from "vitest"
import { playbackCredit, viewThreshold } from "@/utils/gorbox-policy"
import {
  videoInput,
  videoEditInput,
  publishInput,
  heartbeatInput,
  captionInput,
} from "@/schemas/gorbox"
it.each([
  "WEBVTT\n\n00:00:05.000 --> 00:00:01.000\nBackwards\n",
  "WEBVTT\n\n99:99:99.000 --> 99:99:99.001\nInvalid\n",
  "WEBVTT\n\nNot a cue\n",
])("rejects malformed caption cue timing %s", (vtt) => {
  expect(
    captionInput.safeParse({ language: "vi", label: "Vietnamese", vtt }).success
  ).toBe(false)
})
it("preserves omitted fields on partial edits instead of applying creation defaults", () => {
  expect(videoEditInput.parse({ version: 1, title: "Renamed" })).toEqual({
    version: 1,
    title: "Renamed",
  })
})
it("does not credit pause, rewind or replayed sequence", () => {
  const p = {
    duration: 60,
    position: 10,
    previousPosition: 0,
    elapsed: 5,
    playing: true,
    sequence: 1,
    previousSequence: 0,
  }
  expect(playbackCredit(p)).toBe(5)
  expect(playbackCredit({ ...p, playing: false })).toBe(0)
  expect(playbackCredit({ ...p, sequence: 0 })).toBe(0)
  expect(playbackCredit({ ...p, position: 0, previousPosition: 20 })).toBe(0)
  expect(playbackCredit({ ...p, elapsed: 100, position: 60 })).toBe(30)
})
it("scales the view threshold for short clips", () => {
  expect(viewThreshold(120)).toBe(30)
  expect(viewThreshold(10)).toBe(5)
  expect(viewThreshold(2)).toBe(1)
})
it.each([
  { status: "ready" },
  { duration: 42 },
  { mediaAssetId: "foreign" },
  { sourceUrl: "https://foreign.invalid" },
])("rejects client-controlled playback fields %o", (raw) => {
  expect(
    videoInput.safeParse({
      channelId: crypto.randomUUID(),
      title: "Original",
      ...raw,
    }).success
  ).toBe(false)
})
it("requires a future time for scheduled publication", () => {
  expect(
    publishInput.safeParse({ visibility: "scheduled", version: 1 }).success
  ).toBe(false)
  expect(
    publishInput.safeParse({
      visibility: "scheduled",
      version: 1,
      scheduledAt: new Date(Date.now() + 60000).toISOString(),
    }).success
  ).toBe(true)
})
it.each([NaN, Infinity, -1, 7201])(
  "rejects invalid playback positions %s",
  (position) => {
    expect(
      heartbeatInput.safeParse({ position, playing: true, sequence: 0 }).success
    ).toBe(false)
  }
)
it("validates WebVTT and rejects executable content", () => {
  expect(
    captionInput.safeParse({
      language: "vi",
      label: "Vietnamese",
      vtt: "WEBVTT\n",
    }).success
  ).toBe(true)
  expect(
    captionInput.safeParse({
      language: "vi",
      label: "Vietnamese",
      vtt: "WEBVTT\n<script>x</script>",
    }).success
  ).toBe(false)
})
