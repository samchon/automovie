import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareRelease } from "./prepareRelease";

function linear(u: number): number {
  return u;
}

test("releases from the lifted share over the shorter of its sides", () => {
  const release: (travelled: number) => number = prepareRelease(0.25, linear);
  assert.equal(release(0.25), 0);
  assert.equal(release(0.375), 0.5);
  assert.equal(release(0.5), 1);
  assert.equal(release(0.1), 0);
  const late: (travelled: number) => number = prepareRelease(0.75, linear);
  assert.equal(late(0.875), 0.5);
});

test("is released throughout once lifted whole", () => {
  const release: (travelled: number) => number = prepareRelease(1, () => {
    throw new Error("not eased");
  });
  assert.equal(release(0), 1);
});
