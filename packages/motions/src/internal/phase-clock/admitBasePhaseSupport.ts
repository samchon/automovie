import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";
import type { IBaseFootSupports } from "./IBaseFootSupports";
import { prepareBasePhaseSupport } from "./prepareBasePhaseSupport";

/**
 * Admit only supports that can retain world-space plants when time is remapped.
 *
 * Both feet must start planted. The left foot's support is admitted, then the
 * right's unless it is the same support.
 *
 * @param context The action's context.
 * @param end The transition's end, action seconds.
 * @returns The supports under the two feet.
 */
export function admitBasePhaseSupport(
  context: IAutoMovieMotionHumanActionContext,
  end: number,
): IBaseFootSupports {
  return requireHumanValidation(prepareBasePhaseSupport(context, end));
}
