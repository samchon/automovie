import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanTetherDriven,
} from "@automovie/interface";
import { prepareHumanObjectState } from "../object-articulation/prepareHumanObjectState";
import {
  prepareBeginHumanTether as prepareBegin,
} from "../../perform/internal/prepareBeginHumanTether";
import { requireHumanTetherProp as prop } from "../../perform/internal/requireHumanTetherProp";

/** Read driver travel after the tether's first active articulation. */
export function prepareHumanTetherPaid(
  self: IAutoMovieMotionHumanPerformanceState,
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
