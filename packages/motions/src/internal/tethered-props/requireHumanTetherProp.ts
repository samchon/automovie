import type {
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import {
  findHumanProp,
} from "../action-placement";
import { readDeclaredHumanTetherProp as declared } from "./readDeclaredHumanTetherProp";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";

/** Read a declared prop, or refuse. */
export function requireHumanTetherProp(
  self: IHumanPerformanceState,
  subject: string,
): IAutoMovieMotionHumanProp {
  return declared(findHumanProp(self, subject), subject);
}

