import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { HumanPerformanceObject } from "../../perform/internal/HumanPerformanceObject";
import {
  findHumanProp,
} from "../action-placement";
import { refuseHumanMissing } from "../../perform/internal/refuseHumanMissing";

/** Bind articulated state after locating the subject's placed prop. */
export function prepareHumanPlaybackPropState(
  state: IAutoMovieMotionHumanPerformanceState,
  subject: string,
): (t: number) => Record<string, number> {
  const prop: IAutoMovieMotionHumanProp | undefined = findHumanProp(
    state,
    subject,
  )?.prop;
  if (prop === undefined)
    throw refuseHumanMissing("prop", subject, [
      ...state.props.map(({ prop }): string => prop.subject),
    ]);
  return HumanPerformanceObject.prepareState(state, prop);
}
