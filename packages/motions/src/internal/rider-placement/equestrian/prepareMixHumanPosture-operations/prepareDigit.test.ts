import type { IAutoMovieHumanDigitGoal } from "@automovie/interface";

import { assert, describe, it } from "../../../../../../../tooling/test-runner/src/support/unit";
import { prepareDigit } from "./prepareDigit";

const goal = (x: number): IAutoMovieHumanDigitGoal =>
  ({ point: { x, y: 0, z: 0 } }) as IAutoMovieHumanDigitGoal;

describe("prepareDigit", () => {
  it("moves a goal both postures set by the weight", () => {
    const digit = prepareDigit(goal(0), goal(2));
    assert.deepEqual(digit(0.5)?.point, { x: 1, y: 0, z: 0 });
  });

  it("keeps the goal only one posture sets at every weight", () => {
    const a = goal(3);
    assert.equal(prepareDigit(a, undefined)(0.7), a);
    assert.equal(prepareDigit(undefined, a)(0.2), a);
    assert.equal(prepareDigit(undefined, undefined)(0.5), undefined);
  });
});
