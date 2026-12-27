import type { ILooseGrip } from "./ILooseGrip";
import type { ILooseSystem } from "./ILooseSystem";

/**
 * Let a moment act between two rigid bodies, with its rise against their turn.
 *
 * @param grips Both sides, the second one with a negative share.
 * @param moment Newton metres on the first side.
 * @param stiffness The 3 by 3 rise of the moment against the turn, row by row.
 * @param pushed The sides that get it, when these are not both.
 */
export function addMoment(
  system: ILooseSystem,
  grips: readonly ILooseGrip[],
  moment: readonly number[],
  stiffness: readonly number[],
  pushed: readonly ILooseGrip[] = grips,
): void {
  const { right, values, elimination: { starts, sizes, offsets } } = system;
  for (const { node, share } of pushed)
    for (
    let axis: number = 0;
    axis < 3;
    ++axis
  )
    right[starts[node] +
    3 +
    axis] += share * moment[axis];
  for (const one of pushed)
    for (const other of grips) {
      if (one.node < 0 || other.node < 0) continue;
      const factor: number = one.share * other.share;
      // The turns are the last three of the six numbers of a body.
      const turns: number = offsets.get(one.node * sizes.length + other.node)! +
        21;
      for (let k: number = 0; k < 9; ++k)
        values[turns +
          6 * Math.floor(k / 3) +
          (k %
          3)] +=
          factor * stiffness[k];
    }
}
