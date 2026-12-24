import type { ILooseCase } from "./ILooseCase";

/**
 * Find the rigid body at which the loose joints that carry another one end: a
 * free root, or a link that came off.
 *
 * @param second A joint that comes off later than this still carries. Absent,
 *   every one that ever came off counts.
 * @returns -1 where something that is led carries it.
 */
export function findRoot(
  { joints }: Pick<ILooseCase, "joints">,
  rigid: number,
  second: number = Infinity,
): number {
  for (let at: number = rigid; ;) {
    const joint = joints.find(({ child }) => child === at);
    if (!joint || (joint.off !== null && joint.off.second <= second)) return at;
    if (joint.parent < 0) return -1;
    at = joint.parent;
  }
}
