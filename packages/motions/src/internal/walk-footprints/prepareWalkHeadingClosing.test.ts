import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareWalkHeadingClosing } from "./prepareWalkHeadingClosing";

test("keeps the three closing footfalls through the full turn of those steps", (): void => {
  const count = prepareWalkHeadingClosing(30);
  for (const heading of [0, 15, -45, 89.875, 90, -90])
    assert.equal(count(heading), 3);
});

test("adds a footfall when either turn direction would exceed the step limit", (): void => {
  const count = prepareWalkHeadingClosing(30);
  assert.equal(count(90.125), 4);
  assert.equal(count(-90.125), 4);
  assert.equal(count(120), 4);
  assert.equal(count(-120.125), 5);
});
