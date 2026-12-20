import assert from "node:assert/strict";
import { test } from "vitest";

import { activeAllowances } from "./activeAllowances";

test("only the explicit terminal owner includes the closing instant", () => {
  const row = { first: "b", second: "a", startSeconds: 1, endSeconds: 2, maxPenetration: 0.01 };
  const terminal = { ...row, endInclusive: true };
  assert.equal(activeAllowances([row], 2).size, 0);
  assert.equal(activeAllowances([terminal], 2).get("a")?.get("b"), row.maxPenetration);
  assert.equal(activeAllowances([terminal], 2 + 2 * Number.EPSILON).size, 0);
  assert.equal(activeAllowances([{ ...terminal, firstJoints: ["rightHand"] }], 2).size, 0);
});
