import type {
  IAutoMovieIntent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformanceState,
} from "@automovie/interface";

import { readHumanPlaying } from "./readHumanPlaying";

/*
 * How the composition cuts an action into the performer's next one, with
 * what that one plants; none when it is not cut at its own event or share.
 */
export function readHumanAheadCut(
  self: IAutoMovieMotionHumanPerformanceState,
  intent: IAutoMovieIntent,
  ordinal: number,
): IAutoMovieMotionHumanActionContext.ICut | undefined {
  const until: IAutoMovieIntent.IUntil | undefined = intent.until;
  if (until === undefined || (until.type !== "share" && until.type !== "event"))
    return undefined;
  const next: IAutoMovieIntent | undefined = (self.intended.get(
    intent.subject,
  ) ?? [])[ordinal + 1];
  const plant: IAutoMovieMotionHumanActionContext.IPlant | undefined =
    next === undefined ? undefined : readHumanPlaying(next).plant;
  return {
    ...(until.type === "event"
      ? { event: until.event }
      : { share: until.share }),
    ...(plant === undefined ? {} : { plant }),
  };
}
