import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import {
  findHumanProp,
} from "../../internal/action-placement";
import { readDeclaredHumanTetherProp as declared } from "./readDeclaredHumanTetherProp";

/*
 * A declared prop, or a refusal.
 */
function prop(
  self: IAutoMovieMotionHumanPerformanceState,
  subject: string,
): IAutoMovieMotionHumanProp {
  return declared(findHumanProp(self, subject), subject);
}

export { prop as requireHumanTetherProp };
