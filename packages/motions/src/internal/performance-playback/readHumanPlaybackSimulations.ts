import type {
  IAutoMovieMotionHumanSimulation,
} from "@automovie/interface";

import type { HumanPerformanceSimulation } from "../../perform/internal/HumanPerformanceSimulation";

/** Return published simulation records in bake order. */
export function readHumanPlaybackSimulations(
  windows: readonly HumanPerformanceSimulation.IReading[],
): readonly IAutoMovieMotionHumanSimulation[] {
  return windows.map(
    (reading: HumanPerformanceSimulation.IReading): IAutoMovieMotionHumanSimulation =>
      reading.record,
  );
}
