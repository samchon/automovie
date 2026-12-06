import assert from "node:assert/strict";
import { test } from "node:test";

import { partitionHumanPhaseDuration } from "./partitionHumanPhaseDuration";

test("converts each share independently without normalizing their sum", () => {
  assert.deepEqual(partitionHumanPhaseDuration(4, [0, 0.25, 1.5, 0.5]), [0, 1, 6, 2]);
  assert.deepEqual(partitionHumanPhaseDuration(4, []), []);
});
