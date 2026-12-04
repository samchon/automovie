

/** A partial final interval gets its own frame at the real endpoint. */
export function lastPresentationFrame(duration: number, fps: number): number {
  const nearest: number = Math.round(duration * fps);
  return nearest / fps < duration ? nearest + 1 : nearest;
}

/** The preview grid's final frame is allowed to land off the regular interval. */
export function readPresentationFrameTime(frame: number, duration: number, fps: number): number {
  return Math.min(frame / fps, duration);
}

/** Only the exact endpoint can select the last, potentially irregular frame. */
export function nearestPresentationFrame(
  seconds: number,
  duration: number,
  fps: number,
  last: number,
): number {
  return seconds >= duration
    ? last
    : Math.min(last - 1, Math.round(seconds * fps));
}
