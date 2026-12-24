import assert from "node:assert/strict";
import { test } from "vitest";

import { selectPlacedChecks } from "./selectPlacedChecks";

test("a sample without declared tracks selects no check", (): void => {
  assert.deepEqual(selectPlacedChecks({ time: { filmTime: 1 } }), []);
});
