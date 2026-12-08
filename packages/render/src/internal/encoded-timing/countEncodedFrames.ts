/**
 * Count whole frames on the encoded grid by rounding the requested duration to
 * the nearest frame. A nonpositive rate or duration produces zero frames and a
 * count beyond the safe integer range throws.
 * Parameter fps: The frame rate in frames per second.
 * Parameter durationSeconds: The requested running time in seconds.
 * Returns: The number of frames the encoder samples.
 */
export function countEncodedFrames(
  fps: number,
  durationSeconds: number,
): number {
  if (fps <= 0 || durationSeconds <= 0) return 0;

  const count: number = Math.round(durationSeconds * fps);
  if (count > Number.MAX_SAFE_INTEGER)
    throw new RangeError("The encoded frame count must be a safe integer");
  return count;
}
