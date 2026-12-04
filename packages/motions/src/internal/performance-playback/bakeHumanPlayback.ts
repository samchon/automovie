import type {
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanSimulationWindow,
  IAutoMoviePerformanceMode,
} from "@automovie/interface";

import { HumanPerformanceSimulation } from "../../perform/internal/HumanPerformanceSimulation";

/** Append the new bake only after the solver completes its window. */
export async function bakeHumanPlayback<Performance>(
  performance: IAutoMovieMotionHumanPerformance.IView,
  state: IAutoMovieMotionHumanPerformanceState,
  input: IAutoMovieMotionHumanPerformance.IInput,
  windows: readonly HumanPerformanceSimulation.IReading[],
  window: IAutoMovieMotionHumanSimulationWindow,
  mode: IAutoMoviePerformanceMode,
  create: new (
    input: IAutoMovieMotionHumanPerformance.IInput,
    windows: readonly HumanPerformanceSimulation.IReading[],
  ) => Performance,
): Promise<Performance> {
  const reading: HumanPerformanceSimulation.IReading =
    await HumanPerformanceSimulation.bake(performance, state, window, mode);
  return new create(input, [...windows, reading]);
}
