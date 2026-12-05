import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import {
  findHumanProp,
} from "../action-placement";
import { readDeclaredHumanTetherProp as declared } from "./readDeclaredHumanTetherProp";

/** Read a declared prop, or refuse. */
export function requireHumanTetherProp(
  self: IAutoMovieMotionHumanPerformanceState,
  subject: string,
): IAutoMovieMotionHumanProp {
  return declared(findHumanProp(self, subject), subject);
}

