import type {
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformanceState,
} from "@automovie/interface";
import type { IHumanSimulationReading } from "../simulation-playback/IHumanSimulationReading";
import { HumanPerformanceState } from "../performance-state/HumanPerformanceState";
import { resolve as humanPerformanceEntitiesResolve } from "../performance-state/human-performance-entities/resolve";
import { resolve as humanPerformanceForcesResolve } from "../performance-state/human-performance-forces/resolve";

/** The placed performance and any windows carried into its playback. */
interface IHumanPlaybackState {
  resolved: IAutoMovieMotionHumanPerformanceState;
  windows: readonly IHumanSimulationReading[];
}

/** Resolve entities before placing performers against their mutual forces. */
export function prepareHumanPlaybackState(
  input: IAutoMovieMotionHumanPerformance.IInput,
  windows: readonly IHumanSimulationReading[] | undefined,
): IHumanPlaybackState {
  const baked: readonly IHumanSimulationReading[] =
    windows === undefined ? [] : windows;
  const resolved: IAutoMovieMotionHumanPerformanceState =
    humanPerformanceEntitiesResolve(
      input,
      (
        entities: readonly IAutoMovieMotionHumanPerformanceState.IPlannedEntity[],
      ): IAutoMovieMotionHumanPerformanceState =>
        humanPerformanceForcesResolve(
          input,
          (
            exerted: readonly IAutoMovieMotionHumanForce[],
          ): IAutoMovieMotionHumanPerformanceState =>
            new HumanPerformanceState(input, entities, exerted),
        ),
    );
  return { resolved, windows: baked };
}
