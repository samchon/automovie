import type { IAutoMovieMotionHumanDrinkingArm } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { humanDrinkingArmDrinks } from "./humanDrinkingArmDrinks";

/**
 * The drinking bounds, mean plus two standard deviations of the drinking task:
 * shoulder flexion 53.5 ± 7.0° and abduction 39.3 ± 13.0°; the forearm's twist
 * kept 5° inside its range.
 */
const FLEXION: number = 53.5 + 2 * 7.0;
const ABDUCTION: number = 39.3 + 2 * 13.0;
const ROOM: number = 5;

function arm(patch: Partial<IAutoMovieMotionHumanDrinkingArm.IArm>): IAutoMovieMotionHumanDrinkingArm.IArm {
  return { tilt: 0, flexion: 40, abduction: 20, room: 30, twist: 0, ...patch };
}

describe("humanDrinkingArmDrinks", () => {
  test("drinks within every bound, its edges included", () => {
    assert.equal(humanDrinkingArmDrinks(arm({})), true);
    assert.equal(humanDrinkingArmDrinks(arm({ flexion: FLEXION, abduction: ABDUCTION, room: ROOM })), true);
  });

  test("refuses an arm past any one bound", () => {
    assert.equal(humanDrinkingArmDrinks(arm({ flexion: FLEXION + 0.01 })), false);
    assert.equal(humanDrinkingArmDrinks(arm({ abduction: ABDUCTION + 0.01 })), false);
    assert.equal(humanDrinkingArmDrinks(arm({ room: ROOM - 0.01 })), false);
  });
});
