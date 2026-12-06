import { grid } from "./grid";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

test("fills a 6 by 6 table whose rows are independent", () => {
  const table: number[][] = grid(Infinity);
  assert.equal(table.length, 6);
  for (const row of table) assert.deepEqual(row, new Array(6).fill(Infinity));
  table[1]![2] = 3;
  assert.equal(table[2]![2], Infinity);
  assert.equal(table[1]![3], Infinity);
});
