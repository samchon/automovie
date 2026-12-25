import type { ILooseGrip } from "./ILooseGrip";
import type { ILooseSystem } from "./ILooseSystem";
import { addBlock } from "./addBlock";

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
  const { right, elimination: { starts } } = system;
  for (const { node, share } of pushed)
    for (
    let axis: number = 0;
    axis < 3;
    ++axis
  )
    right[starts[node] +
    3 +
    axis] += share * moment[axis];
  const block: number[] = Array.from(
    { length: 36 },
    (_, k) => (k >= 18 && k % 6 >= 3
      ? stiffness[3 * (Math.floor(k / 6) - 3) + (k % 6) - 3]
      : 0),
  );
  for (const one of pushed)
    for (const other of grips)
    addBlock(system, one.node, other.node, block, one.share * other.share);
}
