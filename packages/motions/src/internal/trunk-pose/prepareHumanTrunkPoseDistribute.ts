/* ------------------------------------------------------------------------
 * Shares over the spinal joints within their ranges
 * ---------------------------------------------------------------------- */

/**
 * An angle shared over joints by weights, each within the room its range
 * leaves on the angle's side: the joints take the angle in proportion to
 * their weights; where one fills its room, it keeps that and the rest is
 * shared again over the others in their weights. At most one pass per joint,
 * so the result is a closed form of its inputs.
 * Parameter weights: Each joint's weight, not negative.
 * Returns: The reader of each joint's share, degrees, with the angle's sign,
 * from the angle shared, degrees, either sign, and each joint's room on the
 * angle's side, degrees, not negative; their sum is the angle while it does
 * not exceed the summed rooms of the weighted joints, and that sum beyond.
 */
export function prepareHumanTrunkPoseDistribute(
  weights: readonly number[],
): (angle: number, rooms: readonly number[]) => number[] {
  return (angle: number, rooms: readonly number[]): number[] => {
    const sign: number = Math.sign(angle);
    const joints: IJoint[] = weights.map(
      (weight: number, i: number): IJoint => ({
        weight,
        room: rooms[i]!,
        share: 0,
        open: weight > 0,
      }),
    );
    let rest: number = Math.abs(angle);
    for (let pass: number = 0; pass < joints.length && rest > 0; ++pass) {
      let total: number = 0;
      for (const joint of joints) if (joint.open) total += joint.weight;
      if (total === 0) break;
      // Joints whose proportional share overflows their room take the room
      // and leave the pass; the others are shared again with what remains.
      let filled: boolean = false;
      for (const joint of joints)
        if (joint.open && (rest * joint.weight) / total >= joint.room) {
          joint.share = joint.room;
          joint.open = false;
          filled = true;
        }
      if (filled) {
        rest =
          Math.abs(angle) -
          joints.reduce(
            (sum: number, joint: IJoint): number => sum + joint.share,
            0,
          );
        continue;
      }
      for (const joint of joints)
        if (joint.open) joint.share = (rest * joint.weight) / total;
      rest = 0;
    }
    return joints.map((joint: IJoint): number => sign * joint.share);
  };
}

/**
 * One joint of a shared angle: its weight, its room, the share it has taken
 * and whether it still takes more.
 */
interface IJoint {
  weight: number;
  room: number;
  share: number;
  open: boolean;
}
