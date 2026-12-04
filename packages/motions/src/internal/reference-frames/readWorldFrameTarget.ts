import type { IAutoMovieMotionFrameTargetWorld } from "@automovie/interface";

import type { HumanPostureAt } from "../../authoring/internal/HumanPostureAt";
import type { HumanFrameAt } from "./HumanFrameAt";
import type { IEntityReader } from "./IEntityReader";
import { prepareStillFrameTarget } from "./prepareStillFrameTarget";
import { NOWHERE } from "./NOWHERE";

/** Supply one world target, reusing its frame only if it is time independent. */
export function readWorldFrameTarget(at: HumanFrameAt, fixed: boolean = false): IEntityReader {
  const world = (film: number, input?: HumanPostureAt): IAutoMovieMotionFrameTargetWorld =>
    ({ type: "world", transform: at(film, input) });
  if (fixed) return prepareStillFrameTarget(world(0))();
  return { shape: { type: "world", transform: NOWHERE }, at: world };
}
