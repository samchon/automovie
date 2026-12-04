import type {
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformanceState,
} from "@automovie/interface";

import { HumanPerformanceEntities } from "../../perform/internal/HumanPerformanceEntities";
import { HumanPerformanceForces } from "../../perform/internal/HumanPerformanceForces";
import type { IHumanSimulationReading } from "../simulation-playback/IHumanSimulationReading";
import { HumanPerformanceState } from "../../perform/internal/HumanPerformanceState";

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
    HumanPerformanceEntities.resolve(
      input,
      (
        entities: readonly IAutoMovieMotionHumanPerformanceState.IPlannedEntity[],
      ): IAutoMovieMotionHumanPerformanceState =>
        HumanPerformanceForces.resolve(
          input,
          (
            exerted: readonly IAutoMovieMotionHumanForce[],
          ): IAutoMovieMotionHumanPerformanceState =>
            new HumanPerformanceState(input, entities, exerted),
        ),
    );
  return { resolved, windows: baked };
}
