import type { IAutoMovieFluidDomain } from "@automovie/interface";

import type { AutoMoviePhysicsStepHistoryOperations } from "../../operations/AutoMoviePhysicsStepHistoryOperations";
import type { IFluidReading } from "./IFluidReading";
import type { IFluidReplay } from "./IFluidReplay";
import { advanceFluidReplay } from "./advanceFluidReplay";
import { measureFluidVolume } from "./measureFluidVolume";
import { prepareFluidHistory } from "./prepareFluidHistory";

/**
 * Prepare a reader of the solved steps of a fluid domain that copies none of them.
 *
 * Who needs a few cells of a step reads them here. `prepareFluidDomainReplay` gives whole
 * states and says which step is given for one that cannot be reached.
 */
export function prepareFluidReader(
  domain: IAutoMovieFluidDomain,
  history: AutoMoviePhysicsStepHistoryOperations.IStepHistory = {},
): (step: number) => IFluidReading {
  const { columns, rows, cellX, cellZ } = domain.grid;
  const initial: Float64Array = Float64Array.from(domain.depth);
  const initialVolume: number = measureFluidVolume(initial, cellX * cellZ);
  const replay: IFluidReplay = {
    step: 0,
    depth: initial.slice(),
    volume: initialVolume,
    stationary: Infinity,
    velocityX: new Float64Array((columns + 1) * rows),
    velocityZ: new Float64Array(columns * (rows + 1)),
    sourceVolume: 0,
    drainVolume: 0,
    outflowVolume: 0,
  };
  const seek: ((step: number) => number) | null = prepareFluidHistory(
    domain,
    replay,
    initial,
    initialVolume,
    history,
  );
  if (seek !== null)
    return (step: number): IFluidReading => ({
      step: seek(step > 0 ? Math.floor(step) : 0),
      fluid: replay,
    });

  // Every solved step is kept, so that no read solves it again.
  const baked: IFluidReading["fluid"][] = [
    {
      depth: initial,
      velocityX: replay.velocityX.slice(),
      velocityZ: replay.velocityZ.slice(),
      volume: initialVolume,
      sourceVolume: 0,
      drainVolume: 0,
      outflowVolume: 0,
    },
  ];
  /** The last step that can be reached, as far as it is known. */
  let end: number = domain.solver.maxSteps;
  return (step: number): IFluidReading => {
    const asked: number = step > 0 ? Math.floor(step) : 0;
    while (baked.length <= Math.min(asked, end, replay.stationary)) {
      const next: number = baked.length;
      if (advanceFluidReplay(domain, replay, next) < next) {
        end = next - 1;
        break;
      }
      if (next > replay.stationary) break;
      baked.push({
        depth: replay.depth.slice(),
        velocityX: replay.velocityX.slice(),
        velocityZ: replay.velocityZ.slice(),
        volume: replay.volume,
        sourceVolume: replay.sourceVolume,
        drainVolume: replay.drainVolume,
        outflowVolume: replay.outflowVolume,
      });
    }
    const ticks: number = Math.min(asked, end);
    return {
      step: ticks,
      fluid: baked[Math.min(ticks, replay.stationary)]!,
    };
  };
}
