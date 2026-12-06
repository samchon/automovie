/**
 * The steps of the additive recurrence by the number of components (Roberts
 * 2018, "The unreasonable effectiveness of quasirandom sequences"): the
 * inverse golden ratio for one component, the powers of the inverse plastic
 * constant for two and the powers of the inverse root of `x^4 = x + 1` for
 * three.
 */
export const HUMAN_VARIATION_DRAW_ALPHA: readonly (readonly number[])[] = [
  [],
  [0.6180339887498949],
  [1 / 1.324717957244746, 1 / 1.324717957244746 ** 2],
  [
    1 / 1.2207440846057596,
    1 / 1.2207440846057596 ** 2,
    1 / 1.2207440846057596 ** 3,
  ],
];
