import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareWalkHeadingCapped } from "./prepareWalkHeadingCapped";

test("turns toward the target by at most the bound, either way", () => {
  const capped: (target: number, most: number) => number = prepareWalkHeadingCapped(10);
  assert.equal(capped(25, 30), 25);
  assert.equal(capped(70, 30), 40);
  assert.equal(capped(-50, 30), -20);
  assert.equal(capped(10, 30), 10);
});
