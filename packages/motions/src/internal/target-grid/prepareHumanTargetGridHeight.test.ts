import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanTargetGridHeight } from "./prepareHumanTargetGridHeight";

/** Measures chosen so every named height is an exact binary fraction of 2 m. */
const MEASURE = {
  stature: 2,
  hipHeight: 1,
  thigh: 0.5,
  waistHeight: 1.25,
  chestHeight: 1.5,
  shoulderHeight: 1.625,
  neckHeight: 1.75,
  eyeHeight: 1.875,
  upperArm: 0.25,
  forearm: 0.25,
};

test("reads each named height as a share of stature", () => {
  const height = prepareHumanTargetGridHeight({ measure: MEASURE });
  assert.deepEqual(
    (
      ["floor", "knee", "hip", "waist", "chest", "shoulder", "neck", "eye", "crown"] as const
    ).map(height),
    [0, 0.25, 0.5, 0.625, 0.75, 0.8125, 0.875, 0.9375, 1],
  );
});

test("puts overhead 0.92 of the arm's length above the shoulder", () => {
  const height = prepareHumanTargetGridHeight({ measure: MEASURE });
  assert.equal(height("overhead"), (1.625 + 0.92 * 0.5) / 2);
});
