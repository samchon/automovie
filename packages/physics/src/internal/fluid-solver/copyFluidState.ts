import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidState,
} from "@automovie/interface";

import type { IFluidReading } from "./IFluidReading";
import { measureFluidVolume } from "./measureFluidVolume";

/** Copy a solved step into a state that later reads leave as it is. */
export function copyFluidState(
  domain: IAutoMovieFluidDomain,
  { step, fluid }: IFluidReading,
): IAutoMovieFluidState {
  fluid.volume ??= measureFluidVolume(
    fluid.depth,
    domain.grid.cellX * domain.grid.cellZ,
  );
  return {
    domain: domain.id,
    step,
    time: step * domain.solver.fixedStepDuration,
    depth: Array.from(fluid.depth),
    velocityX: Array.from(fluid.velocityX),
    velocityZ: Array.from(fluid.velocityZ),
    volume: fluid.volume,
    sourceVolume: fluid.sourceVolume,
    drainVolume: fluid.drainVolume,
    outflowVolume: fluid.outflowVolume,
  };
}
