import assert from "node:assert/strict";
import { test } from "vitest";

import { requireAdult } from "./requireAdult";

test("the build admits an adult by actual age before rounding", () => {
  assert.throws(() => requireAdult(17.99, "A"), /must be an adult/u);
  requireAdult(18, "B");
});
