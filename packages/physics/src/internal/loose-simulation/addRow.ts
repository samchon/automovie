import type { ILooseGrip } from "./ILooseGrip";
import type { ILooseSystem } from "./ILooseSystem";
import { addBlock } from "./addBlock";

/**
 * Let a pull act along one direction between two sides, against its growth.
 *
 * The direction has six numbers in world axes: three for the way of a place and three for a
 * turn, which only rigid bodies have.
 *
 * @param grips How the place moves with the nodes of both sides, those of the second side
 *   with a negative share.
 * @param pull Newtons, or newton metres for a turn, that hold the two sides together.
 * @param stiffness Rise of the pull for each unit of the direction.
 * @param condition The unknown that is the pull, or `null` when the pull is known: its node,
 *   which of its numbers, how far the two sides are apart in the direction, and by how much
 *   they give way for each unit of the pull.
 */
export function addRow(
  system: ILooseSystem,
  grips: readonly ILooseGrip[],
  way: readonly number[],
  pull: number,
  stiffness: number,
  condition: { readonly node: number; readonly row: number; readonly miss: number; readonly give: number } | null,
): void {
  const { right, forces, elimination: { starts, sizes } } = system;
  const [a, b, c, d, e, f] = way;
  const own: readonly (readonly number[])[] = grips.map(({ share, arm }) => {
    if (!arm) return [share * a, share * b, share * c];
    const [x, y, z] = arm;
    return [share * a, share * b, share * c, share * (d + y * c - z * b), share * (e + z * a - x * c), share * (f + x * b - y * a)];
  });
  for (const [i, { node, point }] of grips.entries())
    for (const [k, value] of own[i].entries())
      if (point >= 0) forces[3 * point + k] -= pull * value;
      else right[starts[node] + k] -= pull * value;
  if (stiffness !== 0)
    for (const [i, one] of grips.entries())
      for (const [j, other] of grips.entries())
        addBlock(system, one.node, other.node, own[i].flatMap((value) => own[j].map((more) => value * more)), stiffness);
  if (!condition) return;
  const { node, row, miss, give } = condition;
  const size: number = sizes[node];
  const unit: readonly number[] = Array.from({ length: size }, (_, at) => (at === row ? 1 : 0));
  right[starts[node] + row] -= miss - give * pull;
  addBlock(system, node, node, unit.flatMap((value) => unit.map((more) => value * more)), -give);
  for (const [i, one] of grips.entries()) {
    addBlock(system, node, one.node, unit.flatMap((value) => own[i].map((more) => value * more)), 1);
    addBlock(system, one.node, node, own[i].flatMap((value) => unit.map((more) => value * more)), 1);
  }
}
