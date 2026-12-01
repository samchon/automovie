import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

/*
 * The placed action an anchor names, in the list of the anchored actions
 * placed; none before it is placed.
 */
export function findHumanAnchor(
  self: Pick<IAutoMovieMotionHumanPerformanceState, "anchors">,
  anchor: string,
): IAutoMovieMotionHumanPerformanceState.IPlacedSubject | undefined {
  return [...self.anchors].reverse().find(
    ({ id }: IAutoMovieMotionHumanPerformanceState.IPlacedSubject): boolean =>
      id === anchor,
  );
}
