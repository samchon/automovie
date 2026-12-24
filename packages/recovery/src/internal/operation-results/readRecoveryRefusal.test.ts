import assert from "node:assert/strict";
import { test } from "vitest";

import { readRecoveryRefusal } from "./readRecoveryRefusal";
import { RecoveryRefusal } from "./RecoveryRefusal";

test("keeps the code of a refusal and calls every other error internal", (): void => {
  assert.deepEqual(readRecoveryRefusal(new RecoveryRefusal("limit", "too many charts")), {
    code: "limit",
    reason: "too many charts",
  });
  assert.deepEqual(readRecoveryRefusal(new TypeError("no such field")), {
    code: "internal",
    reason: "no such field",
  });
  assert.deepEqual(readRecoveryRefusal("text"), { code: "internal", reason: "text" });
});
