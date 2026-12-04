import type {
  IAutoMovieMotionHumanMeasureFailure,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionPreparationSuccess,
} from "@automovie/interface";

import { HumanPerformanceRead } from "../../perform/internal/HumanPerformanceRead";
import type { HumanPerformanceSimulation } from "../../perform/internal/HumanPerformanceSimulation";
import { prepareShownHumanPlaybackPose } from "./prepareShownHumanPlaybackPose";

/** Bind a display demand with the same baked overlays as individual readers. */
export function prepareHumanPlaybackFrame(
  state: IAutoMovieMotionHumanPerformanceState,
  windows: readonly HumanPerformanceSimulation.IReading[],
  end: number,
  demand: IAutoMovieMotionHumanPerformance.IDisplayDemand,
):
  | IAutoMovieMotionPreparationSuccess<IAutoMovieMotionHumanPerformance.IDisplayReader>
  | IAutoMovieMotionHumanMeasureFailure {
  return HumanPerformanceRead.prepareDisplay(state, end, demand, (subject) =>
    prepareShownHumanPlaybackPose(windows, subject),
  );
}
