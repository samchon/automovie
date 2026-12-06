import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareHeight } from "./prepareHeight";

test("raises the height from its start by the rise's lifted share", () => {
  const height: (t: number) => number = prepareHeight(0.9, 0.2, (t: number): number => t / 2);
  assert.equal(height(0), 0.9);
  assert.equal(height(1), 1);
  assert.equal(height(2), 1.1);
});

test("lowers it for a negative rise", () => {
  const height: (t: number) => number = prepareHeight(1, -0.5, (t: number): number => t);
  assert.equal(height(1), 0.5);
});
