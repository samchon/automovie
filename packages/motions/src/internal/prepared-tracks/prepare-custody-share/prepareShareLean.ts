import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanTrunk,
} from "@automovie/interface";

import { AutoMovieMotionHumanTrunk } from "../../../authoring/AutoMovieMotionHumanTrunk";
import { readHumanValidation } from "../../human-refusal-diagnostics/readHumanValidation";
import type { IShareReachKey } from "./IShareReachKey";

/** Solve the shared lean at the grips' authored keys. */
export function prepareShareLean(
  context: IAutoMovieMotionHumanActionContext,
  keys: readonly IShareReachKey[],
): ReturnType<typeof readHumanValidation<IAutoMovieMotionHumanPreparedPart>> {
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
  return readHumanValidation(context, () => AutoMovieMotionHumanTrunk.within(context, { leans }));
}
