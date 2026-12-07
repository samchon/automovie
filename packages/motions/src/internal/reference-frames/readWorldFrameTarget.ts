import type { IAutoMovieMotionFrameTargetWorld } from "@automovie/interface";

import type { HumanFrameAt } from "./HumanFrameAt";
import type { HumanPostureAt } from "./HumanPostureAt";
import type { IEntityReader } from "./IEntityReader";
import { ORIGIN } from "./ORIGIN";
import { prepareStillFrameTarget } from "./prepareStillFrameTarget";

/** Supply one world target, reusing its frame only if it is time independent. */
export function readWorldFrameTarget(at: HumanFrameAt, fixed: boolean = false): IEntityReader {
  const world = (film: number, input?: HumanPostureAt): IAutoMovieMotionFrameTargetWorld =>
    ({ type: "world", transform: at(film, input) });
  if (fixed) return prepareStillFrameTarget(world(0))();
  return { shape: { type: "world", transform: ORIGIN }, at: world };
}
