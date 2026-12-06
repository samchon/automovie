import { min } from "./min";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

test("reflects the reversed pair's maximum, Min(f, g) = -Max(g, f)", () => {
  const table: readonly (readonly number[])[] = [
    [0, 8],
    [3, 0],
  ];
  assert.equal(min(table, 1, 2), -3);
  assert.equal(min(table, 2, 1), -8);
});
