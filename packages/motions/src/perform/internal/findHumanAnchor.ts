import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

import { HumanPerformanceIndex } from "./HumanPerformanceIndex";

/*
 * The placed action an anchor names, in the list of the anchored actions
 * placed; none before it is placed.
 */
export function findHumanAnchor(
  self: Pick<IAutoMovieMotionHumanPerformanceState, "anchors">,
  anchor: string,
): IAutoMovieMotionHumanPerformanceState.IPlacedSubject | undefined {
  const indexed: HumanPerformanceIndex.IIndex | undefined =
    HumanPerformanceIndex.of(self);
  if (indexed !== undefined) return indexed.anchors.get(anchor);
  for (let i: number = self.anchors.length - 1; i >= 0; --i) {
    const placed: IAutoMovieMotionHumanPerformanceState.IPlacedSubject =
      self.anchors[i]!;
    if (placed.id === anchor) return placed;
  }
  return undefined;
}
