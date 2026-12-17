/**
 * The coarse ladders a staggered stance is searched over (`staggered`), each
 * rung far wider than the film's refinement, tried in the order listed.
 *
 * A lowering whose key folds the trunk into the thighs, or leaves the
 * reaching arm in the thigh, is fitted again over the stance's free freedoms
 * rather than refused: the reaching side's foot set back, the knees and hips
 * lowered a share of the strategy's depth, and the trunk inclined toward the
 * reaching side. Each is a partial free-freedom fit of the bend law's own key
 * (escalate fitting only as far as needed), and a fixed count of the keys the
 * static checks admit is searched for a grasp.
 */
export const STAGGER: {
  /**
   * How far the reaching side's foot is set back, as shares of the longest
   * adjustment step (`pickUpAdjust.STEP`): none, then sixths up to half of
   * it, which carries that side's thigh back from under the trunk and the
   * arm.
   */
  readonly steps: readonly number[];

  /**
   * The shares of the strategy's deepest hip drop the key takes, the full
   * drop first: straighter knees keep the thighs back under the hips and out
   * from under an inclined trunk.
   */
  readonly depths: readonly number[];

  /**
   * Degrees of frontal inclination toward the reaching side added to the
   * law's own (`prepareLateral`): none, then a fifth and two fifths of the
   * 50 degrees the trunk inclines sideways while the chest, which takes half
   * of it (`bend-lowering/listed`), stays within its 25 degree range.
   */
  readonly laterals: readonly number[];

  /**
   * The most keys the static checks admit that are searched for a grasp, the
   * fixed probe count that bounds the discovery.
   */
  readonly probes: number;
} = {
  steps: [0, 1 / 6, 2 / 6, 3 / 6],
  depths: [1, 0.8, 0.6, 0.4, 0.2],
  laterals: [0, 10, 20],
  probes: 12,
};
