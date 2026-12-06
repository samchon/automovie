import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { plateau } from "./plateau";

test("rises over its first share, holds and falls over its last share", () => {
  assert.deepEqual(plateau(10, 0.15, 0.2), [
    [0, 0],
    [0.15 * 10, 1],
    [(1 - 0.2) * 10, 1],
    [10, 0],
  ]);
});
