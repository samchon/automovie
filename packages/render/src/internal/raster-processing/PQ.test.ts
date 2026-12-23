import assert from "node:assert/strict";
import { test } from "vitest";

import { PQ } from "./PQ";

test("meets the values BT.2408 states and inverts itself", (): void => {
  for (const [light, value] of [[0, 0], [100, 0.508], [203, 0.581], [1_000, 0.752], [10_000, 1]] as const) {
    assert.ok(Math.abs(PQ.encode(light) - value) < 5e-4, String(light));
    assert.ok(Math.abs(PQ.decode(PQ.encode(light)) - light) <= light * 1e-9 + 1e-9, String(light));
  }
});
