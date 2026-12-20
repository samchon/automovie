import { withFrameGrid } from "./withFrameGrid";

/** A partial final interval gets its own frame at the real endpoint. */
export function lastPresentationFrame(duration: number, fps: number): number {
  return withFrameGrid(fps, (grid) => grid.frame(duration, "ceiling"));
}
