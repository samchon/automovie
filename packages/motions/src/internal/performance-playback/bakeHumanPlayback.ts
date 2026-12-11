import type {
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanSimulationWindow,
  IAutoMoviePerformanceMode,
  IAutoMoviePhysicalCoupledTargetError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import type { IHumanSimulationReading } from "../simulation-playback/IHumanSimulationReading";
import { bakeHumanSimulationWindow } from "../simulation-playback/bakeHumanSimulationWindow";

/**
 * Append the new bake only after the solver completes its window.
 *
 * The copy shares the placed performance, which depends on the authored input
 * alone, and differs only in its baked windows: the immutable model and the
 * per-window data stay apart, as MuJoCo shares one `mjModel` between the
 * `mjData` states that step it (mujoco/include/mujoco/mjmodel.h, mjdata.h).
 */
export async function bakeHumanPlayback<Performance extends IAutoMovieMotionHumanPerformance.IView>(
  performance: Performance,
  state: IHumanPerformanceState,
  input: IAutoMovieMotionHumanPerformance.IInput,
  windows: readonly IHumanSimulationReading[],
  window: IAutoMovieMotionHumanSimulationWindow,
  mode: IAutoMoviePerformanceMode,
  create: new (
    input: IAutoMovieMotionHumanPerformance.IInput,
    windows: readonly IHumanSimulationReading[],
    resolved: IHumanPerformanceState,
  ) => Performance,
): Promise<IAutoMovieResult<Performance, IAutoMoviePhysicalCoupledTargetError>> {
  const reading = await bakeHumanSimulationWindow(performance, state, window, mode);
  if (!reading.success) return { ...reading, value: performance };
  return { success: true, value: new create(input, [...windows, reading.value], state) };
}
