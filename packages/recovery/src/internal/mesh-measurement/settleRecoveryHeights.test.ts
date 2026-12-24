import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { settleRecoveryHeights } from "./settleRecoveryHeights";

describe("settleRecoveryHeights", (): void => {
  test("joins heights that differ by rounding and keeps those that differ by more", (): void => {
    const far: [number, number, number][] = [[1000, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
    const step: number = 1000 * Number.EPSILON;
    assert.deepEqual(settleRecoveryHeights([5 + step, 5, 5 + 2 * step, 5 + 1e-9], far), [5, 5, 5, 5 + 1e-9]);
  });
});
