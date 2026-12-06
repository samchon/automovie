import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { humanSampledKnotLimit } from "./humanSampledKnotLimit";

test("takes the knots of the fewest halvings of a fifth that reach the step", () => {
  // Six uniform knots span fifths; each halving doubles the spans.
  assert.equal(humanSampledKnotLimit(1, 0.2), 6);
  assert.equal(humanSampledKnotLimit(1, 0.1), 11);
  assert.equal(humanSampledKnotLimit(1, 0.09), 21);
  assert.equal(humanSampledKnotLimit(1, 1), 6);
});

test("brings the spacing to the step and no further", () => {
  for (const [width, step] of [
    [3, 1e-3],
    [0.7, 0.013],
    [12, 0.25],
  ] as const) {
    const spans: number = humanSampledKnotLimit(width, step) - 1;
    assert.ok(width / spans <= step * (1 + 1e-9));
    if (spans > 5) assert.ok(width / (spans / 2) > step);
  }
});
