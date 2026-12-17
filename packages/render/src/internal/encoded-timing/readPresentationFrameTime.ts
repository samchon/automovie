/** The preview grid's final frame is allowed to land off the regular interval. */
export function readPresentationFrameTime(
  frame: number,
  duration: number,
  fps: number,
): number {
  return Math.min(frame / fps, duration);
}
