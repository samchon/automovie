import { AutoMovieEngineMotionProfile } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionProfile,
} from "@automovie/interface";

import type { IHumanProfileSpan } from "../action-preparation/IHumanProfileSpan";
import { placeHumanKeys } from "../../compose/prepared/placeHumanKeys";
import { prepareHumanProfileError } from "../action-preparation/prepareHumanProfileError";
import { prepareHumanStateCurve } from "./prepareHumanStateCurve";

/*
 * A damped, pendulum, braked or other closed-form profile as a width-1 curve
 * over a window, keyed at its start and end and as closely as the evaluator's
 * read needs to stay within the bound.
 */
export function prepareHumanProfileCurve(
  span: IHumanProfileSpan,
): IAutoMovieMotionHumanPreparedCurve {
  const plan: IAutoMovieMotionProfile.IPlan =
    AutoMovieEngineMotionProfile.prepare(span.profile);
  return prepareHumanStateCurve(plan)(
    placeHumanKeys({
      times: [span.start, plan.start, plan.end, span.end].filter(
        (time: number, i: number): boolean =>
          i === 0 || i === 3 || (span.start < time && time < span.end),
      ),
      error: prepareHumanProfileError(plan, span.bound),
    }),
  );
}
