import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { predictPaeth } from "./predictPaeth";

describe("predictPaeth", (): void => {
  test("picks the neighbour nearest left + up - corner", (): void => {
    // Estimates 20, 20 and 15: left, then up, then the corner is nearest.
    assert.equal(predictPaeth(20, 10, 10), 20);
    assert.equal(predictPaeth(10, 20, 10), 20);
    assert.equal(predictPaeth(10, 20, 15), 15);
    // Estimate 16 from left 11, up 15, corner 10: up is 1 away.
    assert.equal(predictPaeth(11, 15, 10), 15);
  });

  test("breaks a tie with the corner toward left, then toward up", (): void => {
    // Left 0, up 3, corner 2: estimate 1 is 1 from left and corner, 2 from up.
    assert.equal(predictPaeth(0, 3, 2), 0);
    // Left 0, up 3, corner 1: estimate 2 is 2 from left, 1 from up and corner.
    assert.equal(predictPaeth(0, 3, 1), 3);
    // Left 1, up 4, corner 2: estimate 3 is 2 from left, 1 from up and corner.
    assert.equal(predictPaeth(1, 4, 2), 4);
  });

  test("predicts zero from an all-zero neighbourhood, as before the first row and column", (): void => {
    assert.equal(predictPaeth(0, 0, 0), 0);
    assert.equal(predictPaeth(5, 0, 0), 5);
    assert.equal(predictPaeth(0, 10, 0), 10);
  });
});
