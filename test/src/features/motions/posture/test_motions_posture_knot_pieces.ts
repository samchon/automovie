import { TestValidator } from "@nestia/e2e";

import type { IHumanKnot } from "../../../../../packages/motions/src/posture/internal/IHumanKnot";
import { splitHumanKnots } from "../../../../../packages/motions/src/posture/internal/splitHumanKnots";

/**
 * `splitHumanKnots` splits a curve's knots into rest-to-rest pieces at every
 * interior knot with a dwell; the first and the last knot's dwells split
 * nothing.
 *
 * Scenarios:
 *
 * 1. Five knots, the third with a dwell: pieces 0 to 2 and 2 to 4.
 * 2. Dwells on the first and the last knot only: one piece.
 * 3. Two knots make one piece and one knot none.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines piece partition at internal dwells and the behavior of boundary-only and short knot sequences.
 * @evidence contracts/development/testing.md#behavioral-verification Splits five knots with an internal hold, adds end-only dwells and repeats for one and two knots.
 * @evidence contracts/development/testing.md#independent-expectations The third knot divides index ranges 0–2 and 2–4. End holds add no pieces and one knot has no interval.
 */
export function test_motions_posture_knot_pieces(): void {
  function knot(dwell: number): IHumanKnot {
    return { position: [0], dwell };
  }

  // 1. An interior hold.
  TestValidator.equals(
    "an interior hold splits the curve",
    splitHumanKnots([knot(0), knot(0), knot(1), knot(0), knot(2)]),
    [
      { first: 0, last: 2 },
      { first: 2, last: 4 },
    ],
  );

  // 2. End holds.
  TestValidator.equals(
    "end holds split nothing",
    splitHumanKnots([knot(1), knot(0), knot(3)]),
    [{ first: 0, last: 2 }],
  );

  // 3. Short curves.
  TestValidator.equals("two knots", splitHumanKnots([knot(0), knot(0)]), [
    { first: 0, last: 1 },
  ]);
  TestValidator.equals("one knot", splitHumanKnots([knot(0)]), []);
}
