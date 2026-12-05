import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { refuseHumanTether as refuse } from "./refuseHumanTether";

/**
 * The prop of a state a prop's name found, or a refusal.
 */
function declared(
  state: IAutoMovieMotionHumanPerformanceState.IPropState | undefined,
  subject: string,
): IAutoMovieMotionHumanProp {
  if (state === undefined)
    throw refuse("tether", subject, `no prop is named ${subject}`);
  return state.prop;
}

export { declared as readDeclaredHumanTetherProp };
