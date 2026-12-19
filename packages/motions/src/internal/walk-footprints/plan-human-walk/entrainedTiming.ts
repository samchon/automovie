import type {
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanValidationFailure } from "../../human-refusal-diagnostics/humanValidationFailure";
import type { IHumanWalkTiming } from "./IHumanWalkTiming";

/**
 * The steps an entrained walk takes. Walkers holding hands fall into step
 * (Zivotofsky and Hausdorff 2007, J NeuroEng Rehabil 4:28), so the walk takes
 * as many steps as the partner, none while the partner stands, and each lifts
 * at the partner's toe-off and lands at its heel strike of the same index,
 * counted from the partner's first toe-off. The partner must walk: each foot
 * lands before the next one lifts.
 */
export function entrainedTiming(
  context: Pick<IAutoMovieMotionHumanActionContext, "offset" | "subject">,
  partner: IAutoMovieMotionHumanPreparedPart,
): IAutoMovieResult<IHumanWalkTiming, IAutoMovieMotionError, null> {
  const lifts: number[] = [];
  const lands: number[] = [];
  for (const { name, time } of [...partner.events].sort(
    (a: IAutoMovieMotionEvent, b: IAutoMovieMotionEvent): number => a.time - b.time,
  )) {
    const event: RegExpExecArray | null = /^(?:left|right)(ToeOff|HeelStrike)\d+$/.exec(
      name,
    );
    if (event !== null) (event[1] === "ToeOff" ? lifts : lands).push(time);
  }
  if (
    lifts.length !== lands.length ||
    lifts.some(
      (lift: number, i: number): boolean =>
        !(lift < lands[i]!) ||
        (i + 1 < lifts.length && !(lands[i]! < lifts[i + 1]!)),
    )
  )
    return humanValidationFailure(context, [{
      kind: "parameter",
      axis: "entrain",
      value: lifts.length,
      feasible: null,
      reason: "the partner's toe-offs and heel strikes do not alternate as a walk's",
      fix: "entrain to a complete walk from rest to rest",
    }]);
  if (lifts.length === 0) return { success: true, value: { lifts, lands } };
  const opening: number = lifts[0]!;
  return {
    success: true,
    value: {
      lifts: lifts.map((lift: number): number => lift - opening),
      lands: lands.map((land: number): number => land - opening),
    },
  };
}
