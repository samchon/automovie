import type {
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanSimulationWindow,
  IAutoMoviePerformanceMode,
} from "@automovie/interface";

import { bakeHumanSimulationWindow } from "../simulation-playback/bakeHumanSimulationWindow";
import type { IHumanSimulationReading } from "../simulation-playback/IHumanSimulationReading";

/** Append the new bake only after the solver completes its window. */
export async function bakeHumanPlayback<Performance>(
  performance: IAutoMovieMotionHumanPerformance.IView,
  state: IAutoMovieMotionHumanPerformanceState,
  input: IAutoMovieMotionHumanPerformance.IInput,
  windows: readonly IHumanSimulationReading[],
  window: IAutoMovieMotionHumanSimulationWindow,
  mode: IAutoMoviePerformanceMode,
  create: new (
    input: IAutoMovieMotionHumanPerformance.IInput,
    windows: readonly IHumanSimulationReading[],
  ) => Performance,
): Promise<Performance> {
  const reading: IHumanSimulationReading =
    await bakeHumanSimulationWindow(performance, state, window, mode);
  return new create(input, [...windows, reading]);
}
