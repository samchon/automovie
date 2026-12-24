import type { ILooseGrip } from "./ILooseGrip";
import type { ILooseSystem } from "./ILooseSystem";
import { addBlock } from "./addBlock";

/**
 * Write how a force on one place rises against the way of another one.
 *
 * With `J` as the movement of a place for a movement of a node, a node of the first place and one
 * of the other share the block `J' K J`.
 *
 * @param pushed How the place moves on which the force acts.
 * @param moved How the place moves whose way changes the force. Often it is the same one.
 * @param stiffness The 3 by 3 rise of the force against that way.
 */
export function addGripBlocks(
  system: ILooseSystem,
  pushed: readonly ILooseGrip[],
  moved: readonly ILooseGrip[],
  stiffness: readonly number[],
): void {
  const [rows, columns]: readonly (readonly (readonly number[])[])[] = [pushed, moved].map(
    (grips) => grips.map(({ arm }) => moveOf(arm)),
  );
  for (const [i, one] of pushed.entries())
    for (const [j, other] of moved.entries()) {
      if (one.node < 0 || other.node < 0) continue;
      const [tall, wide]: [number, number] = [
        rows[i].length / 3,
        columns[j].length / 3,
      ];
      const block: number[] = [];
      for (let row: number = 0; row < tall; ++row)
        for (let column: number = 0; column < wide; ++column) {
          let sum: number = 0;
          for (let a: number = 0; a < 3; ++a)
            for (let b: number = 0; b < 3; ++b)
              sum += rows[i][tall * a +
              row] * stiffness[3 * a +
              b] * columns[j][wide * b +
              column];
          block.push(sum);
        }
      addBlock(system, one.node, other.node, block, one.share * other.share);
    }
}

/** Movement of a place for that of its node, row by row: three numbers wide for a point, six for a body. */
function moveOf(
  arm: readonly [number, number, number] | null,
): readonly number[] {
  if (!arm) return [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const [x, y, z] = arm;
  return [1, 0, 0, 0, z, -y, 0, 1, 0, -z, 0, x, 0, 0, 1, y, -x, 0];
}
