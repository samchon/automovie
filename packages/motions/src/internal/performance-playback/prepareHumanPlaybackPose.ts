import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMoviePose,
} from "@automovie/interface";

import { HumanPerformanceRead } from "../../perform/internal/HumanPerformanceRead";
import type { HumanPerformanceSimulation } from "../../perform/internal/HumanPerformanceSimulation";
import { prepareShownHumanPlaybackPose } from "./prepareShownHumanPlaybackPose";

/** Use the settled pose when the subject has no baked window. */
export function prepareHumanPlaybackPose(
  state: IAutoMovieMotionHumanPerformanceState,
  windows: readonly HumanPerformanceSimulation.IReading[],
  subject: string,
): (t: number) => IAutoMoviePose {
  const shown: ReturnType<typeof prepareShownHumanPlaybackPose> =
    prepareShownHumanPlaybackPose(windows, subject);
  const base: (t: number) => IAutoMoviePose = HumanPerformanceRead.preparePose(
    state,
    subject,
    shown === undefined,
  );
  return shown === undefined
    ? base
    : (t: number): IAutoMoviePose => shown(t, base(t));
}
