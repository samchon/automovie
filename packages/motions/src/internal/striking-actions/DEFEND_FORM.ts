/**
 * The defences' geometric shares, all provisional (missing: measured boxing
 * and kickboxing defence geometry by skill; IBA coaching manual pp. 57 to 67
 * describes the shapes only):
 *
 * - `slipMargin`: metres the head clears the fist's edge by in a slip or a
 *   sway, beyond its own radius and the fist's.
 * - `checkAhead`, `checkOut`: where a check raises its knee, ahead of the hips
 *   and out to the attacked side, each a share of the thigh.
 * - `parryAt`: the share of the forearm ahead of the struck region where a
 *   parry meets the fist.
 * - `blockAt`: the share of the forearm from the elbow a high block braces
 *   beside the temple.
 */
export const DEFEND_FORM = {
  slipMargin: 0.05,
  checkAhead: 0.8,
  checkOut: 0.35,
  parryAt: 1,
  blockAt: 0.5,
} as const;
