/**
 * The cosine and sine weights used by `selfAction`'s roll, with the first
 * peak at midcycle. Ease from and to zero over the outer quarters, with half
 * radius at each ramp's midpoint. The curve passes through the interior keys.
 */
export const JOINT_ORBIT_WEIGHTS: readonly (readonly [number, number])[] = [
  [0, 0],
  [-Math.SQRT1_2 / 2, -Math.SQRT1_2 / 2],
  [0, -1],
  [Math.SQRT1_2, -Math.SQRT1_2],
  [1, 0],
  [Math.SQRT1_2, Math.SQRT1_2],
  [0, 1],
  [-Math.SQRT1_2 / 2, Math.SQRT1_2 / 2],
];
