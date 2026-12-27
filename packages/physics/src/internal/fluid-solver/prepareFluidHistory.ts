import type { IAutoMovieFluidDomain } from "@automovie/interface";

import { AutoMoviePhysicsStepHistoryOperations } from "../../operations/AutoMoviePhysicsStepHistoryOperations";
import { STEP_HISTORY_BYTES } from "../step-history/STEP_HISTORY_BYTES";
import type { IFluidCheckpoint } from "./IFluidCheckpoint";
import type { IFluidReplay } from "./IFluidReplay";
import { advanceFluidReplay } from "./advanceFluidReplay";

type IStepHistory = AutoMoviePhysicsStepHistoryOperations.IStepHistory;
type IStepStore = AutoMoviePhysicsStepHistoryOperations.IStepStore;
const prepareStepStore = AutoMoviePhysicsStepHistoryOperations.prepareStepStore;

/**
 * Prepare the checkpoint clock of a fluid, or return null when every step fits.
 *
 * A checkpoint keeps three volume ledgers. A baked step also keeps the total
 * volume, and includes step zero. The budget counts their binary64 payloads.
 *
 * @returns A seek to the requested step, reporting the last reachable step if earlier.
 */
export function prepareFluidHistory(
  domain: IAutoMovieFluidDomain,
  replay: IFluidReplay,
  initial: Float64Array,
  initialVolume: number,
  history: IStepHistory,
): ((step: number) => number) | null {
  const { maxSteps } = domain.solver;
  const entries = initial.length +
    replay.velocityX.length +
    replay.velocityZ.length;
  const stateBytes = (entries + 3) * Float64Array.BYTES_PER_ELEMENT;
  const bakedBytes = stateBytes + Float64Array.BYTES_PER_ELEMENT;
  if (history.stride === undefined && history.bytes === undefined && history.steps === undefined &&
    (maxSteps + 1) * bakedBytes <= STEP_HISTORY_BYTES) return null;

  const store: IStepStore = prepareStepStore<IFluidCheckpoint>(
    `fluid domain "${domain.id}"`,
    maxSteps,
    // The depths, both face velocities and the three volume ledgers.
    stateBytes,
    history,
    {
      get step(): number {
        return replay.step;
      },
      reset: (): void => {
        replay.depth.set(initial);
        replay.volume = initialVolume;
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
        replay.volume = null;
        replay.step = step;
      },
    },
  );
  let last: number = maxSteps;
  function seek(to: number): void {
    store.seek(Math.min(to, replay.stationary), (next: number): void => {
      const reached: number = advanceFluidReplay(domain, replay, next);
      if (reached < next) last = reached;
      // Complete this seek without checkpointing the same state at every later stride.
      else if (replay.stationary <= next) replay.step = to;
    });
    if (replay.step > replay.stationary) replay.step = replay.stationary;
  }

  return (step: number): number => {
    seek(Math.min(step, last));
    // An overflow leaves no state. Restore the last complete one.
    if (replay.step > last) seek(last);
    return Math.min(step, last);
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
