import type { IAutoMovieFluidDomain } from "@automovie/interface";

import type { IFluidReading } from "../fluid-solver/IFluidReading";
import type { IFluidReplay } from "../fluid-solver/IFluidReplay";
import { advanceFluidReplay } from "../fluid-solver/advanceFluidReplay";
import { prepareFluidReader } from "../fluid-solver/prepareFluidReader";
import { STEP_HISTORY_BYTES } from "../step-history/STEP_HISTORY_BYTES";
import type { IEmitterDepths } from "./IEmitterDepths";
import { prepareBirthDepths } from "./prepareBirthDepths";
import { slotEmitterCells } from "./slotEmitterCells";

/**
 * Bind the depths of the cells under the emitters.
 *
 * When the depths fit, one state advances to the furthest requested step and each step adds
 * one number per emitter cell. Longer clocks use checkpoints with the same cell indices.
 */
export function prepareEmitterDepths(
  domain: IAutoMovieFluidDomain,
): IEmitterDepths {
  const { columns, rows } = domain.grid;
  const { maxSteps } = domain.solver;
  const slots: ReadonlyMap<number, number> = slotEmitterCells(domain);
  const count: number = slots.size;
  if (count * (maxSteps + 1) * Float64Array.BYTES_PER_ELEMENT > STEP_HISTORY_BYTES) {
    const read: (step: number) => IFluidReading = prepareFluidReader(domain);
    return {
      reach: (step) => read(step).step,
      depthAt: prepareBirthDepths(slots, read),
    };
  }

  const cells: readonly number[] = [...slots.keys()];
  /** The depths of the cells at step 0, then at step 1 and so on. */
  const kept: number[] = cells.map((cell) => domain.depth[cell]!);
  let replay: IFluidReplay | undefined;
  /** The step up to which the domain is solved. */
  let solved: number = 0;
  /** The last step that can be reached, as far as it is known. */
  let end: number = maxSteps;
  /** The step from which nothing changes any more. */
  let still: number = Infinity;

  function reach(step: number): number {
    while (solved < Math.min(step, end, still)) {
      replay ??= {
        step: 0,
        stationary: Infinity,
        depth: Float64Array.from(domain.depth),
        velocityX: new Float64Array((columns + 1) * rows),
        velocityZ: new Float64Array(columns * (rows + 1)),
        volume: null,
        drainVolume: 0,
        sourceVolume: 0,
        outflowVolume: 0,
      };
      // Without an emitter only the step at which the clock stops is asked.
      const next: number = count === 0 ? Math.min(step, end) : solved + 1;
      const reached: number = advanceFluidReplay(domain, replay, next);
      solved = reached;
      if (reached < next) {
        end = reached;
        break;
      }
      still = replay.stationary;
      if (next <= still) for (const cell of cells) kept.push(replay.depth[cell]!);
    }
    if (solved >= Math.min(end, still)) replay = undefined;
    return Math.min(step, end);
  }

  return {
    reach,
    depthAt: (cell, step) =>
      kept[Math.min(reach(step), still) * count + slots.get(cell)!]!,
  };
}
