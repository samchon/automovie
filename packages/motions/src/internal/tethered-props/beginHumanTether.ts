import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanTether,
} from "@automovie/interface";

import { prepareBeginHumanTether as prepareBegin } from "./prepareBeginHumanTether";
import { requireHumanTetherProp as prop } from "./requireHumanTetherProp";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";

/**
 * The film second a drive or a track first moves a line's articulation:
 * `-Infinity` for a track, `Infinity` where none does and for a free line.
 */
export function beginHumanTether(
  self: IHumanPerformanceState,
  { length }: IAutoMovieMotionHumanTether,
): number {
  if (length.kind === "free") return Infinity;
  const owner: IAutoMovieMotionHumanProp = prop(self, length.articulation.prop);
  return prepareBegin(self, owner, length.articulation.point)();
}
