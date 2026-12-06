import { spans } from "./spans";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

test("refuses one finger and intervals outside the practical span", () => {
  assert.equal(spans(2, 2, 0), Infinity);
  // 1-2: MaxPrac 10, MinPrac -5.
  assert.equal(spans(1, 2, 11), Infinity);
  assert.equal(spans(1, 2, -6), Infinity);
});

test("scores rules 1-3 inside the practical span", () => {
  assert.equal(spans(1, 2, 10), 9);
  // At MinPrac -5: 2 * (-3 + 5) below MinComf and 1 * (1 + 5) below MinRel.
  assert.equal(spans(1, 2, -5), 10);
  assert.equal(spans(1, 2, 2), 0);
});
