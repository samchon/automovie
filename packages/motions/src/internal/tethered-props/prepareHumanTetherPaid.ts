import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanTetherDriven,
} from "@automovie/interface";

import { prepareHumanObjectState } from "../object-articulation/prepareHumanObjectState";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import {
  prepareBeginHumanTether as prepareBegin,
} from "./prepareBeginHumanTether";
import { requireHumanTetherProp as prop } from "./requireHumanTetherProp";

/** Read driver travel after the tether's first active articulation. */
export function prepareHumanTetherPaid(
  self: IHumanPerformanceState,
  length: IAutoMovieMotionHumanTetherDriven,
  tied: IAutoMovieMotionHumanPerformanceState.ITethered | undefined,
  owner: IAutoMovieMotionHumanProp = prop(self, length.articulation.prop),
): (t: number) => number {
  const { point }: IAutoMovieMotionHumanTetherDriven["articulation"] =
    length.articulation;
  const state: ReturnType<typeof prepareHumanObjectState> =
    prepareHumanObjectState(self, owner);
  const begin: () => number = prepareBegin(self, owner, point);
  return (t: number): number =>
    (tied?.start ?? begin()) > t ? 0 : (state(t)[point] ?? 0);
}
