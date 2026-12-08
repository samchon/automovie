/**
 * The roots of the subtrees welded into their parent segment: the MuJoCo
 * humanoid's jointless `hand_right`, `hand_left` and `head`, and the toes its
 * leaf feet do not have (`model/humanoid/humanoid.xml`
 */
export const WELDS: readonly string[] = [
  "leftHand",
  "rightHand",
  "leftToes",
  "rightToes",
  "neck",
];
