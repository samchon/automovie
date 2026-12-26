import type { ILooseGrip } from "./ILooseGrip";
import type { ILooseSystem } from "./ILooseSystem";

/**
 * Write how a force on one place rises against the way of another one.
 *
 * With `J` as the movement of a place for a movement of a node, a node of the first place and one
 * of the other share the block `J' K J`. A node carries the place along, and a body also turns it
 * about its centre, so `J` is the unit matrix beside the arm as a cross product. Each of its
 * columns has at most two numbers that are not 0, and only their products are added.
 *
 * @param pushed How the place moves on which the force acts.
 * @param moved How the place moves whose way changes the force. Often it is the same one.
 * @param stiffness The 3 by 3 rise of the force against that way.
 */
export function addGripBlocks(
  { elimination: { sizes, offsets }, values }: ILooseSystem,
  pushed: readonly ILooseGrip[],
  moved: readonly ILooseGrip[],
  stiffness: readonly number[],
): void {
  for (const { node: from, share: given, arm: head } of pushed) {
    if (from < 0) continue;
    const tall: number = head ? 6 : 3;
    for (const { node: to, share: taken, arm: tail } of moved) {
      if (to < 0) continue;
      const wide: number = tail ? 6 : 3;
      const at: number = offsets.get(from * sizes.length + to)!;
      const factor: number = given * taken;
      for (let row: number = 0; row < tall; ++row) {
        // The two numbers p and q of this row of J', each times the row of K at which it stands.
        let a: number = 3 * row;
        let b: number = 0;
        let p: number = 1;
        let q: number = 0;
        if (row === 3) {
          a = 3;
          b = 6;
          p = -head![2];
          q = head![1];
        } else if (row === 4) {
          a = 0;
          b = 6;
          p = head![2];
          q = -head![0];
        } else if (row === 5) {
          a = 0;
          b = 3;
          p = -head![1];
          q = head![0];
        }
        const px: number = p * stiffness[a]!;
        const py: number = p * stiffness[a + 1]!;
        const pz: number = p * stiffness[a + 2]!;
        const qx: number = q * stiffness[b]!;
        const qy: number = q * stiffness[b + 1]!;
        const qz: number = q * stiffness[b + 2]!;
        const place: number = at + wide * row;
        values[place]! += factor * (px + qx);
        values[place + 1]! += factor * (py + qy);
        values[place + 2]! += factor * (pz + qz);
        if (!tail) continue;
        const [x, y, z] = tail;
        values[place + 3]! += factor * (py * -z + pz * y + qy * -z + qz * y);
        values[place + 4]! += factor * (px * z + pz * -x + qx * z + qz * -x);
        values[place + 5]! += factor * (px * -y + py * x + qx * -y + qy * x);
      }
    }
  }
}
