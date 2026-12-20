import type { IDormandPrinceControl } from "./IDormandPrinceControl";

/**
 * The step controller, as the same code's DOPCOR defaults and applies it,
 * read there line by line: the safety factor `safe`, the bounds `fac1` and
 * `fac2` on a step's change, the stabilizing exponent `beta` on the last
 * accepted error, the floor `previous` on that error (its `facold`, which
 * also starts there), and the share `stretch` of a step past which the last
 * one is taken to the end at once (its `1.01`).
 */
export const DORMAND_PRINCE_STEP_CONTROL: Readonly<IDormandPrinceControl> = {
  safety: 0.9,
  least: 0.2,
  most: 10,
  beta: 0.04,
  previous: 1e-4,
  stretch: 1.01,
};
