import type { ILooseSystem } from "./ILooseSystem";
import { addBlock } from "./addBlock";

/**
 * Let a pull act against the growth of one number that several nodes move.
 *
 * @param moves How it grows with each node. A node may stand in the list more than once.
 * @param pull The present pull.
 * @param stiffness Rise of the pull for each unit of the number.
 * @param condition The unknown that is the pull, or `null` when the pull is known: its node, which of
 *   its numbers, how far the number is from where it shall be, and by how much it gives way for each
 *   unit of the pull.
 * @param pushed What the pull acts on, when that is not all that moves the number. The system is
 *   then lopsided, as friction makes it too.
 */
export function addMoves(
  system: ILooseSystem,
  moves: readonly IMoved[],
  pull: number,
  stiffness: number,
  condition: { readonly node: number; readonly row: number; readonly miss: number; readonly give: number } | null,
  pushed: readonly IMoved[] = moves,
): void {
  const { right, forces, elimination: { starts, sizes } } = system;
  for (const { node, point, numbers } of pushed)
    for (const [k, value] of numbers.entries())
      if (point >= 0) forces[3 * point + k] -= pull * value;
      else right[starts[node] + k] -= pull * value;
  if (stiffness !== 0)
    for (const one of pushed)
      for (const other of moves)
        addBlock(system, one.node, other.node, one.numbers.flatMap((value) => other.numbers.map((
          more,
        ) => value * more)), stiffness);
  if (!condition) return;
  const { node, row, miss, give } = condition;
  const size: number = sizes[node];
  const unit: readonly number[] = Array.from(
    { length: size },
    (_, at) => (at === row ? 1 : 0),
  );
  right[starts[node] + row] -= miss - give * pull;
  addBlock(
    system,
    node,
    node,
    unit.flatMap((value) => unit.map((more) => value * more)),
    -give,
  );
  for (const { node: one, numbers } of moves)
    addBlock(system, node, one, unit.flatMap((
    value,
  ) => numbers.map((
    more,
  ) => value * more)), 1);
  for (const { node: one, numbers } of pushed)
    addBlock(system, one, node, numbers.flatMap((
    value,
  ) => unit.map((
    more,
  ) => value * more)), 1);
}

/** How a number that a pull works on grows with one node of the system. */
interface IMoved {
  /** Number of the node, or -1 for a point that is led. */
  readonly node: number;

  /** Number of the point, or -1 for a rigid body. */
  readonly point: number;

  /** Its change for each number of the node. */
  readonly numbers: readonly number[];
}
