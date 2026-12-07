import type {
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import {
  findHumanProp,
} from "../action-placement";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { readDeclaredHumanTetherProp as declared } from "./readDeclaredHumanTetherProp";

/** Read a declared prop, or refuse. */
export function requireHumanTetherProp(
  self: IHumanPerformanceState,
  subject: string,
): IAutoMovieMotionHumanProp {
  return declared(findHumanProp(self, subject), subject);
}
