import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanTrunk,
} from "@automovie/interface";

import { prepareTrunkWithinReach } from "../../motion-compiler/reach/trunk/prepareTrunkWithinReach";
import type { IShareReachKey } from "./IShareReachKey";

/** Solve the shared lean at the grips' authored keys. */
export function prepareShareLean(
  context: IAutoMovieMotionHumanActionContext,
  keys: readonly IShareReachKey[],
): ReturnType<typeof prepareTrunkWithinReach> {
  const leans: readonly IAutoMovieMotionHumanTrunk.IWithinLean[] = keys.map(
    (key: IShareReachKey): IAutoMovieMotionHumanTrunk.IWithinLean => ({
      start: key.before,
      time: key.time,
      readEnd: key.time,
      holdEnd: key.time,
      end: key.after,
      goal: key.goal,
    }),
  );
  return prepareTrunkWithinReach(context, { leans });
}
