import { weak } from "./weak";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

test("charges one point for the fourth or fifth finger only (rule 6)", () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(weak), [0, 0, 0, 1, 1]);
});
