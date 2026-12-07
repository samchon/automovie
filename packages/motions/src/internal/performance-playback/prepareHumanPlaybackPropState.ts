import type {
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import {
  findHumanProp,
} from "../action-placement";
import { refuseHumanMissing } from "../human-performance-reading/refuseHumanMissing";
import { prepareHumanObjectState } from "../object-articulation/prepareHumanObjectState";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";

/** Bind articulated state after locating the subject's placed prop. */
export function prepareHumanPlaybackPropState(
  state: IHumanPerformanceState,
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
  return prepareHumanObjectState(state, prop);
}
