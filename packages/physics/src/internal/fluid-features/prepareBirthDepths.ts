import type { IFluidReading } from "../fluid-solver/IFluidReading";
import { STEP_HISTORY_BYTES } from "../step-history/STEP_HISTORY_BYTES";

/**
 * Bind the depths at which drops are born, keeping those of the emitters' cells alone.
 *
 * Drops of one picture are born at many steps, and the next picture asks nearly the same
 * ones. A fixed number of steps is kept, so that they are not solved again.
 *
 * @param read The solved steps of the domain.
 * @returns The metres of fluid in the cell of an emitter at a step.
 */
export function prepareBirthDepths(
  slots: ReadonlyMap<number, number>,
  read: (step: number) => IFluidReading,
): (cell: number, birthStep: number) => number {
  const cells: readonly number[] = [...slots.keys()];
  const count: number = cells.length;
  // A share of the history's bytes, with 64 of them for each entry beside its depths.
  const capacity: number = Math.max(
    16,
    Math.floor(STEP_HISTORY_BYTES / (16 * (count * 8 + 64))),
  );
  const births: Map<number, Float64Array> = new Map();
  let earlier: number | undefined;
  return (cell: number, birthStep: number): number => {
    let entry: Float64Array | undefined = births.get(birthStep);
    if (entry === undefined) {
      const { depth } = read(birthStep).fluid;
      if (births.size >= capacity) {
        const oldest: number = births.keys().next().value!;
        // A backward seek before the retained window must not displace
        // every subsequent birth when playback resumes in forward order.
        const victim: number = earlier ?? oldest;
        earlier = birthStep < oldest ? birthStep : undefined;
        entry = births.get(victim)!;
        births.delete(victim);
      } else {
        entry = new Float64Array(count);
      }
      for (let slot: number = 0; slot < count; ++slot)
        entry[slot] = depth[cells[slot]!]!;
      births.set(birthStep, entry);
    }
    return entry[slots.get(cell)!]!;
  };
}
