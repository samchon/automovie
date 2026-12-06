import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { preparePhase } from "./preparePhase";

test("is a quarter at the first left heel strike and gains one per stride", () => {
  const phase: (t: number) => number = preparePhase(0.5, 1.25);
  assert.equal(phase(0.5), 0.25);
  assert.equal(phase(1.75), 1.25);
  assert.ok(Math.abs(phase(0) + 0.15) <= 1e-15);
});
