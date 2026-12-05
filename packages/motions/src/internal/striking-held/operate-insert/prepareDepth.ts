import type { IAutoMovieMotionHumanOperateInsert } from "@automovie/interface";

/**
 * Prepare how far the working point is in at a ratio of the stroke.
 * Parameter mechanism: The insertion, its depth resolved (`operateInsertRoute`).
 * Returns: Metres along the axis from the mouth, at a ratio of the stroke:
 * 0 at its start, 1 at its end.
 */
export function prepareDepth(
  mechanism: IAutoMovieMotionHumanOperateInsert.IMechanism,
): (ratio: number) => number {
  const depth: number = mechanism.depth!;
  return mechanism.withdraw === true
    ? (ratio: number): number =>
        (depth * (1 - Math.cos(2 * Math.PI * ratio))) / 2
    : (ratio: number): number => depth * ratio;
}
