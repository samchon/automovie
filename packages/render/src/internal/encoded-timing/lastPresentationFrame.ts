/** A partial final interval gets its own frame at the real endpoint. */
export function lastPresentationFrame(duration: number, fps: number): number {
  const nearest: number = Math.round(duration * fps);
  return nearest / fps < duration ? nearest + 1 : nearest;
}
