import type { IAutoMovieHumanBonePlacement } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validatePlacement } from "./validatePlacement";

function placement(rotation: number[], position: number[] = [0, 1, 0]): IAutoMovieHumanBonePlacement {
  // Decoded data reaches the validator untyped, whatever arity it carries.
  return JSON.parse(JSON.stringify({ bone: "hips", position, rotation }));
}

describe("validatePlacement", (): void => {
  test("admits a position triple with a unit quaternion within 1e-6 of unit squared length", (): void => {
    validatePlacement(placement([0, 0, 0, 1]));
    validatePlacement(placement([0.5, 0.5, 0.5, 0.5]));
    validatePlacement(placement([0, 0, 0, Math.sqrt(1 + 9e-7)]));
  });

  test("refuses a quaternion off unit length beyond the tolerance", (): void => {
    for (const rotation of [
      [0, 0, 0, Math.sqrt(1 + 2e-6)],
      [0, 0, 0, 0],
      [1, 1, 0, 0],
    ])
      assert.throws(() => validatePlacement(placement(rotation)), /Invalid or duplicate polygon placement: hips/);
  });

  test("refuses a position or rotation of the wrong arity, as decoded data can carry", (): void => {
    assert.throws(() => validatePlacement(placement([0, 0, 0, 1], [0, 1])), /hips/);
    assert.throws(() => validatePlacement(placement([0, 0, 1])), /hips/);
    assert.throws(() => validatePlacement(placement([0, 0, 0, 1, 0])), /hips/);
  });
});
