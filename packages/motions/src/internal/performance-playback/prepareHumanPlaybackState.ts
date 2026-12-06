import type {
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformanceState,
} from "@automovie/interface";
import { HumanPerformanceState } from "../performance-state/HumanPerformanceState";
import { resolve as humanPerformanceEntitiesResolve } from "../performance-state/human-performance-entities/resolve";
import { resolve as humanPerformanceForcesResolve } from "../performance-state/human-performance-forces/resolve";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";

/** Resolve entities before placing performers against their mutual forces. */
export function prepareHumanPlaybackState(
  input: IAutoMovieMotionHumanPerformance.IInput,
): IHumanPerformanceState {
  return humanPerformanceEntitiesResolve(
    input,
    (
      entities: readonly IAutoMovieMotionHumanPerformanceState.IPlannedEntity[],
    ): IHumanPerformanceState =>
      humanPerformanceForcesResolve(
        input,
        (
          exerted: readonly IAutoMovieMotionHumanForce[],
        ): IHumanPerformanceState =>
          new HumanPerformanceState(input, entities, exerted),
      ),
  );
}
