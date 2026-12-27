import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidState,
} from "@automovie/interface";

import { AutoMoviePhysicsStepHistoryOperations } from "../../operations/AutoMoviePhysicsStepHistoryOperations";
import { STEP_HISTORY_BYTES } from "../step-history/STEP_HISTORY_BYTES";
import type { IFluidCheckpoint } from "./IFluidCheckpoint";
import type { IFluidReplay } from "./IFluidReplay";
import { advanceFluidReplay } from "./advanceFluidReplay";

type IStepHistory = AutoMoviePhysicsStepHistoryOperations.IStepHistory;
type IStepStore = AutoMoviePhysicsStepHistoryOperations.IStepStore;
const prepareStepStore = AutoMoviePhysicsStepHistoryOperations.prepareStepStore;

/** One solved step, kept so that no read solves it again. */
interface IBakedFluidStep {
  readonly depth: Float64Array;
  readonly velocityX: Float64Array;
  readonly velocityZ: Float64Array;
  readonly volume: number;
  readonly sourceVolume: number;
  readonly drainVolume: number;
  readonly outflowVolume: number;
}

/**
 * Prepare a replay of a caller-admitted fluid domain from its authored depths
 * and still faces to absolute steps of its fixed clock.
 *
 * A step beyond `maxSteps` gives the fluid at that step, and one behind a depth or
 * a speed that no number holds gives it at the last step before. So the fluid stands
 * from there on, and the state tells by its own `step` which one it is. A step below
 * zero gives the authored state, and one between two steps the earlier of them.
 *
 * Storage uses a unit-invariant byte budget (`STEP_HISTORY_BYTES`, 64 MiB):
 * when `(maxSteps + 1) * stateBytes <= STEP_HISTORY_BYTES`, every solved step is
 * kept; beyond that byte budget, replay transparently
 * falls back to checkpointed `prepareStepStore`, returning the bit-identical
 * `IAutoMovieFluidState` for every reachable step `0..last`, independent of
 * length, mass, or time units.
 *
 * A step is solved when it or a later one is first asked. With a custom history
 * budget or stride, or beyond the byte budget, a read at or after the last one
 * advances from it and an earlier step replays from the nearest kept checkpoint.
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
  const stateBytes: number = (cells + faceX + faceZ + 3) * 8;
  const initial = Float64Array.from(domain.depth);
  const replay: IFluidReplay = {
    step: 0,
    depth: initial.slice(),
    volume: null,
    stationary: Infinity,
    velocityX: new Float64Array(faceX),
    velocityZ: new Float64Array(faceZ),
    sourceVolume: 0,
    drainVolume: 0,
    outflowVolume: 0,
  };
  const customHistory: boolean =
    history.stride !== undefined ||
    history.bytes !== undefined ||
    history.steps !== undefined;
  const maxSteps: number = domain.solver.maxSteps;
  const measureVolume = (): number => {
    let volume: number = 0;
    for (let cell: number = 0; cell < cells; ++cell)
      volume += replay.depth[cell]! * area;
    return volume;
  };
  const initialVolume: number = measureVolume();
  replay.volume = initialVolume;
  if (!customHistory && (maxSteps + 1) * stateBytes <= STEP_HISTORY_BYTES) {
    const baked: IBakedFluidStep[] = [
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
    let end: number = maxSteps;
    const dt: number = domain.solver.fixedStepDuration;
    return (step: number): IAutoMovieFluidState => {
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
          volume: replay.volume!,
          sourceVolume: replay.sourceVolume,
          drainVolume: replay.drainVolume,
          outflowVolume: replay.outflowVolume,
        });
      }
      const ticks: number = Math.min(asked, end);
      const entry: IBakedFluidStep = baked[Math.min(ticks, replay.stationary)]!;
      return {
        domain: domain.id,
        step: ticks,
        time: ticks * dt,
        depth: Array.from(entry.depth),
        velocityX: Array.from(entry.velocityX),
        velocityZ: Array.from(entry.velocityZ),
        volume: entry.volume,
        sourceVolume: entry.sourceVolume,
        drainVolume: entry.drainVolume,
        outflowVolume: entry.outflowVolume,
      };
    };
  }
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

  /** The last step that can be reached, as far as it is known. */
  let last: number = maxSteps;
  function seek(to: number): void {
    store.seek(to, (next: number): void => {
      const reached: number = advanceFluidReplay(domain, replay, next);
      if (reached < next) last = reached;
    });
  }

  return (step: number): IAutoMovieFluidState => {
    seek(step > 0 ? Math.min(Math.floor(step), last) : 0);
    // An overflow on the way leaves no state, so the last one before it is set again.
    if (replay.step > last) seek(last);
    const ticks: number = replay.step;
    return {
      domain: domain.id,
      step: ticks,
      time: ticks * domain.solver.fixedStepDuration,
      depth: Array.from(replay.depth),
      velocityX: Array.from(replay.velocityX),
      velocityZ: Array.from(replay.velocityZ),
      volume: replay.volume ??= measureVolume(),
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
