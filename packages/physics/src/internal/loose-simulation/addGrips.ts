import type { ILooseGrip } from "./ILooseGrip";
import type { ILooseSystem } from "./ILooseSystem";
import { addBlock } from "./addBlock";
import { addForce } from "./addForce";

/**
 * Let a force act at a place that several nodes move, with the rise of the force against the way.
 *
 * With `J` as the movement of the place for a movement of a node, the node gets `J' f`, and
 * two nodes share the block `J' K J`. Both sides of a pair stand in one list, the second one
 * with a negative share, so the forces on both add up to nothing.
 *
 * @param stiffness The 3 by 3 rise of the force against the way of the place, or `null` for none.
 */
export function addGrips(system: ILooseSystem, grips: readonly ILooseGrip[], force: readonly number[], stiffness: readonly number[] | null): void {
  const { right, forces, elimination: { starts } } = system;
  for (const { node, point, share, arm } of grips) {
    if (point >= 0) {
      addForce(forces, point, force, share);
      continue;
    }
    const at: number = starts[node];
    for (let axis: number = 0; axis < 3; ++axis) right[at + axis] += share * force[axis];
    const [x, y, z]: readonly number[] = arm!;
    right[at + 3] += share * (y * force[2] - z * force[1]);
    right[at + 4] += share * (z * force[0] - x * force[2]);
    right[at + 5] += share * (x * force[1] - y * force[0]);
  }
  if (!stiffness) return;
  const moves: readonly (readonly number[])[] = grips.map(({ arm }) => moveOf(arm));
  for (const [i, one] of grips.entries())
    for (const [j, other] of grips.entries()) {
      if (one.node < 0 || other.node < 0) continue;
      const [tall, wide]: [number, number] = [moves[i].length / 3, moves[j].length / 3];
      const block: number[] = [];
      for (let row: number = 0; row < tall; ++row)
        for (let column: number = 0; column < wide; ++column) {
          let sum: number = 0;
          for (let a: number = 0; a < 3; ++a)
            for (let b: number = 0; b < 3; ++b) sum += moves[i][tall * a + row] * stiffness[3 * a + b] * moves[j][wide * b + column];
          block.push(sum);
        }
      addBlock(system, one.node, other.node, block, one.share * other.share);
    }
}

/** Movement of a place for that of its node, row by row: three numbers wide for a point, six for a body. */
function moveOf(arm: readonly [number, number, number] | null): readonly number[] {
  if (!arm) return [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const [x, y, z] = arm;
  return [1, 0, 0, 0, z, -y, 0, 1, 0, -z, 0, x, 0, 0, 1, y, -x, 0];
}
