import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidState,
} from "@automovie/interface";

import { AutoMoviePhysicsStepHistoryOperations } from "../../operations/AutoMoviePhysicsStepHistoryOperations";
import type { IFluidCheckpoint } from "./IFluidCheckpoint";
import type { IFluidReplay } from "./IFluidReplay";
import { advanceFluidReplay } from "./advanceFluidReplay";

type IStepHistory = AutoMoviePhysicsStepHistoryOperations.IStepHistory;
type IStepStore = AutoMoviePhysicsStepHistoryOperations.IStepStore;
const prepareStepStore = AutoMoviePhysicsStepHistoryOperations.prepareStepStore;

/**
 * Prepare a replay of a caller-admitted fluid domain from its authored depths
 * and still faces to absolute steps of its fixed clock.
 *
 * A read at or after the last one advances from it. An earlier step, or a read
 * after a failed one, replays from the nearest state `history` keeps. Each step
 * runs the same operations in the same order as a replay from zero, so a state
 * depends only on its step.
 */
export function prepareFluidDomainReplay(
  domain: IAutoMovieFluidDomain,
  history: IStepHistory = {},
): (step: number) => IAutoMovieFluidState {
  const columns: number = domain.grid.columns;
  const rows: number = domain.grid.rows;
  const cells: number = columns * rows;
  const area: number = domain.grid.cellX * domain.grid.cellZ;
  const faceX: number = (columns + 1) * rows;
  const faceZ: number = columns * (rows + 1);
  const replay: IFluidReplay = {
    step: 0,
    depth: Float64Array.from(domain.depth),
    velocityX: new Float64Array(faceX),
    velocityZ: new Float64Array(faceZ),
    fluxX: new Float64Array(faceX),
    fluxZ: new Float64Array(faceZ),
    donorX: new Int32Array(faceX),
    donorZ: new Int32Array(faceZ),
    sourceCell: new Float64Array(cells),
    drainCell: new Float64Array(cells),
    scale: new Float64Array(cells),
    sourceVolume: 0,
    drainVolume: 0,
    outflowVolume: 0,
  };
  const store: IStepStore = prepareStepStore<IFluidCheckpoint>(
    `fluid domain "${domain.id}"`,
    domain.solver.maxSteps,
    // The depths, both face velocities and the three volume ledgers.
    (cells + faceX + faceZ + 3) * 8,
    history,
    {
      get step(): number {
        return replay.step;
      },
      reset: (): void => {
        replay.depth.set(domain.depth);
        replay.velocityX.fill(0);
        replay.velocityZ.fill(0);
        replay.sourceVolume = 0;
        replay.drainVolume = 0;
        replay.outflowVolume = 0;
        replay.step = 0;
      },
      save: (into: IFluidCheckpoint | undefined): IFluidCheckpoint => {
        if (into === undefined)
          return {
            depth: replay.depth.slice(),
            velocityX: replay.velocityX.slice(),
            velocityZ: replay.velocityZ.slice(),
            sourceVolume: replay.sourceVolume,
            drainVolume: replay.drainVolume,
            outflowVolume: replay.outflowVolume,
          };
        copyFluidCheckpoint(replay, into);
        return into;
      },
      load: (state: IFluidCheckpoint, step: number): void => {
        copyFluidCheckpoint(state, replay);
        replay.step = step;
      },
    },
  );

  return (step: number): IAutoMovieFluidState => {
    const ticks: number = Math.floor(step);
    if (ticks < 0 || ticks !== step)
      throw new Error(
        `fluid domain "${domain.id}" cannot be seeked to step ${step}: an absolute step must be a non-negative integer`,
      );
    if (ticks > domain.solver.maxSteps)
      throw new Error(
        `fluid domain "${domain.id}" cannot be seeked to step ${step}: the declared budget stops at ${domain.solver.maxSteps}`,
      );
    store.seek(ticks, (to: number): void =>
      advanceFluidReplay(domain, replay, to),
    );

    let volume: number = 0;
    for (let cell: number = 0; cell < cells; ++cell)
      volume += replay.depth[cell] * area;
    return {
      domain: domain.id,
      step: ticks,
      time: ticks * domain.solver.fixedStepDuration,
      depth: Array.from(replay.depth),
      velocityX: Array.from(replay.velocityX),
      velocityZ: Array.from(replay.velocityZ),
      volume,
      sourceVolume: replay.sourceVolume,
      drainVolume: replay.drainVolume,
      outflowVolume: replay.outflowVolume,
    };
  };
}

/** Copy the carried state between a replay and a kept state. */
function copyFluidCheckpoint(
  from: IFluidCheckpoint,
  into: IFluidCheckpoint,
): void {
  into.depth.set(from.depth);
  into.velocityX.set(from.velocityX);
  into.velocityZ.set(from.velocityZ);
  into.sourceVolume = from.sourceVolume;
  into.drainVolume = from.drainVolume;
  into.outflowVolume = from.outflowVolume;
}
