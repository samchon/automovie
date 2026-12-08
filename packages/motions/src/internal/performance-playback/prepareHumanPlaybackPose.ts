import type {
  IAutoMoviePose,
} from "@automovie/interface";

import {
  prepareHumanPerformancePose,
} from "../human-performance-reading/prepareHumanPerformancePose";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import type { IHumanSimulationReading } from "../simulation-playback/IHumanSimulationReading";
import { prepareShownHumanPlaybackPose } from "./prepareShownHumanPlaybackPose";

/** Use the settled pose when the subject has no baked window. */
export function prepareHumanPlaybackPose(
  state: IHumanPerformanceState,
  windows: readonly IHumanSimulationReading[],
  subject: string,
): (t: number) => IAutoMoviePose {
  const shown: ReturnType<typeof prepareShownHumanPlaybackPose> =
    prepareShownHumanPlaybackPose(windows, subject);
  const base: (t: number) => IAutoMoviePose = prepareHumanPerformancePose(
    state,
    subject,
    shown === undefined,
  );
  return shown === undefined
    ? base
    : (t: number): IAutoMoviePose => shown(t, base(t));
}
