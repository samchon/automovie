import { max } from "./max";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

test("reads row f and column g of a span table, fingers counted from 1", () => {
  const table: readonly (readonly number[])[] = [
    [0, 8],
    [3, 0],
  ];
  assert.equal(max(table, 1, 2), 8);
  assert.equal(max(table, 2, 1), 3);
  assert.equal(max(table, 2, 2), 0);
});
