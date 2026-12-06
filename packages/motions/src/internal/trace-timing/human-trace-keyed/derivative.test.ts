import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { derivative } from "./derivative";

describe("derivative", () => {
  test("differentiates power-basis coefficients term by term", () => {
    // d/du (1 + 2u + 3u² + 4u³) = 2 + 6u + 12u².
    assert.deepEqual(derivative([1, 2, 3, 4]), [2, 6, 12]);
  });

  test("differentiates a constant to the empty polynomial", () => {
    assert.deepEqual(derivative([5]), []);
  });
});
