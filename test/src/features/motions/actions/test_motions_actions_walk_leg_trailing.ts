import { TestValidator } from "@nestia/e2e";

import type {
  IWalkLegLegs,
} from "../../../../../packages/motions/src/internal/locomotion/IWalkLegLegs";
import {
  prepareWalkLegBehind,
} from "../../../../../packages/motions/src/internal/locomotion/prepareWalkLegBehind";
import {
  prepareWalkLegTrailing,
} from "../../../../../packages/motions/src/internal/locomotion/prepareWalkLegTrailing";
import { nclose } from "../../internal/nclose";

/**
 * `walkLeg.trailing` is how far a thigh trails behind vertical in the pelvis's
 * sagittal plane: the hip-to-ankle line's angle back from vertical, less the
 * knee's bend at that reach (`prepareBehind`, the law of cosines on the thigh,
 * the shank and the hip-to-ankle distance, a reach past the straight leg read
 * straight).
 *
 * Scenarios, 0.4 m thighs and shanks, the pelvis facing +Z:
 *
 * 1. A straight leg, the ankle 0.8 m below the hip, trails 0.
 * 2. The same leg with the ankle 30 degrees behind trails 30, and turned with the
 *    pelvis to face +X, the ankle behind along -X, again 30.
 * 3. The ankle 0.4 m below the hip folds the knee by 60 degrees (an equilateral
 *    triangle), which brings the thigh 60 forward: it trails -60.
 * 4. `prepareBehind` reads 0 past the straight leg and pi / 3 at 0.4 m.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Thigh trailing reads in the pelvis's sagittal frame and subtracts the knee's bend.
 * @evidence contracts/development/testing.md#behavioral-verification Calls trailing and bend preparation on straight, rotated, shortened and overextended reaches.
 * @evidence contracts/development/testing.md#independent-expectations A 30-degree rear direction stays the same when the whole frame turns. Equal 0.4 m sides give a 60-degree bend and the overextended input is read straight.
 */
export function test_motions_actions_walk_leg_trailing(): void {
  const legs: IWalkLegLegs = { measure: { thigh: 0.4, shank: 0.4 } };
  const trailing = prepareWalkLegTrailing(legs);
  const forward = trailing(0);
  const sideways = trailing(90);
  const hip: { x: number; y: number; z: number } = { x: 0, y: 1, z: 0 };
  const back: number = (30 * Math.PI) / 180;
  TestValidator.predicate(
    "the trail",
    nclose(forward(hip, { x: 0, y: 0.2, z: 0 }), 0, STRAIGHT) &&
      nclose(
        forward(hip, {
          x: 0,
          y: 1 - 0.8 * Math.cos(back),
          z: -0.8 * Math.sin(back),
        }),
        30,
        STRAIGHT,
      ) &&
      nclose(
        sideways(hip, {
          x: -0.8 * Math.sin(back),
          y: 1 - 0.8 * Math.cos(back),
          z: 0,
        }),
        30,
        STRAIGHT,
      ) &&
      nclose(forward(hip, { x: 0, y: 0.6, z: 0 }), -60, ROUNDING),
  );
  const behind: (reach: number) => number = prepareWalkLegBehind(legs);
  TestValidator.predicate(
    "the knee",
    behind(1) === 0 && nclose(behind(0.4), Math.PI / 3, ROUNDING),
  );
}

/** Rounding of a few trigonometric products, degrees and radians. */
const ROUNDING: number = 1e-9;

/**
 * Rounding of a straight knee, degrees: `acos` at 1 keeps only half the digits
 * of its argument, so a cosine one rounding off 1 reads about a microdegree.
 */
const STRAIGHT: number = 1e-5;
