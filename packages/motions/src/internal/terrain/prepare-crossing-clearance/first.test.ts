import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { first } from "./first";

test("keeps each value at its first place only", () => {
  const list: readonly string[] = ["a", "b", "a", "c", "b"];
  assert.deepEqual(list.filter(first), ["a", "b", "c"]);
  assert.equal(first("a", 2, list), false);
  assert.equal(first("c", 3, list), true);
});
