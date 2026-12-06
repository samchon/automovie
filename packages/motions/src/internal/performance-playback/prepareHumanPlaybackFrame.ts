import type {
  IAutoMovieMotionHumanMeasureFailure,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionPreparationSuccess,
} from "@automovie/interface";

import {
  prepareHumanPerformanceDisplay,
} from "../human-performance-reading/display/prepareHumanPerformanceDisplay";
import type { IHumanSimulationReading } from "../simulation-playback/IHumanSimulationReading";
import { prepareShownHumanPlaybackPose } from "./prepareShownHumanPlaybackPose";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";

/** Bind a display demand with the same baked overlays as individual readers. */
export function prepareHumanPlaybackFrame(
  state: IHumanPerformanceState,
  windows: readonly IHumanSimulationReading[],
  end: number,
  demand: IAutoMovieMotionHumanPerformance.IDisplayDemand,
):
  | IAutoMovieMotionPreparationSuccess<IAutoMovieMotionHumanPerformance.IDisplayReader>
  | IAutoMovieMotionHumanMeasureFailure {
  return prepareHumanPerformanceDisplay(state, end, demand, (subject) =>
    prepareShownHumanPlaybackPose(windows, subject),
  );
}
