/** Bounds credit by elapsed server time. Duplicate/out-of-order packets never earn credit. */
export function playbackCredit(input: {
  duration: number
  position: number
  previousPosition: number
  elapsed: number
  playing: boolean
  sequence: number
  previousSequence: number
}) {
  if (input.sequence <= input.previousSequence) return 0
  if (!input.playing) return 0
  return Math.max(
    0,
    Math.min(
      30,
      input.elapsed,
      input.position - input.previousPosition,
      input.duration
    )
  )
}
export function viewThreshold(duration: number) {
  return Math.min(30, Math.max(0.5, duration * 0.5))
}
