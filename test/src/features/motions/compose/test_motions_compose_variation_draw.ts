import { test_motions_compose_variation_draw as verify } from "../../../../../packages/motions/src/internal/seeded-variation/test_motions_compose_variation_draw.test";

/**
 * The draws and bound rules of the seeded variation
 * (`AutoMovieMotionHumanVariationDraw`) have the distributions and bounds their
 * documents state.
 *
 * A normal truncated at 2 spreads has mean 0 and variance `1 - 2 * 2 phi(2) /
 * (Phi(2) - Phi(-2)) = 0.7737`, a standard deviation of 0.8796. A standard
 * normal disc cut at radius 2 puts `(1 - e^-0.5) / (1 - e^-2) = 0.455` of its
 * points within radius 1. The cell rule gives `MARGIN` (0.8) of the distance to
 * the nearer midpoint: on names 0, 1 and 3, a value of 0.2 keeps 0.8 * 0.3 =
 * 0.24, 0.6 keeps 0.8 * 0.1 = 0.08, 2.5 keeps 0.8 * 0.5 = 0.4 (the open side
 * mirrors the inner one), and 0.5 or 5 keep nothing.
 *
 * Scenarios:
 *
 * 1. Over 400 repeats, `normals` stays within [-2, 2] with mean 0 and standard
 *    deviation 0.8796, each within 0.05.
 * 2. Over 400 repeats, `disc` stays within radius 2 and puts 0.455 +- 0.04 of its
 *    points within radius 1.
 * 3. `cell` gives the five values above, and 0 on an axis of one name.
 * 4. `basis` is a right-handed orthonormal frame along its direction, including a
 *    nearly vertical one, and along +Z for a zero direction.
 * 5. `quantity` lies between the spread's two ends and narrows from a novice to an
 *    elite; `scalar` never exceeds its bound, and gives 0 without room.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names seeded stream stability, truncated normal and disc checks, cell boundaries, oriented bases and skill-scaled offset bounds.
 * @evidence contracts/development/testing.md#behavioral-verification Draws from 400 deterministic series and calls the cell, basis, quantity and scalar helpers on explicit fixtures. Reads sample moments, point frequencies, determinant and limits.
 * @evidence contracts/development/testing.md#independent-expectations The truncated distributions give standard deviation 0.8796 and disc mass 0.455 within radius 1, checked against fixed tolerances. Named cell midpoints determine literal limits. Unit dot products and determinant 1 certify the basis, and explicit scalar caps set the offset bounds.
 */
export function test_motions_compose_variation_draw(): void {
  verify();
}
