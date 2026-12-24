import { withFrameGrid } from "../encoded-timing/withFrameGrid";

/** Map film endpoints to the final displayed frame on the same grid as capture. */
export function prepareDiagnosticFrame(
  fps: number,
  duration: number,
): (second: number) => number {
  return withFrameGrid(fps, (grid) => {
    const last: number = Math.max(0, grid.frame(duration) - 1);
    return (second: number): number =>
      Math.min(last, grid.frame(Math.max(0, second)));
  });
}
