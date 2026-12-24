import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { measureRecoverySoftLoss } from "../least-squares/measureRecoverySoftLoss";
import type { IRecoveryPixelLoss } from "./IRecoveryPixelLoss";
import { measureRecoveryPixelLoss } from "./measureRecoveryPixelLoss";

describe("measureRecoveryPixelLoss", (): void => {
  test("is the soft loss without a limit", (): void => {
    const { cost, weight } = measureRecoverySoftLoss(5, 2);
    const loss: IRecoveryPixelLoss = measureRecoveryPixelLoss(3, 4, 2, Infinity, 0, 0);
    assert.deepEqual([loss.cost, loss.objective], [cost, cost]);
    loss.root.flat().forEach((value: number, at: number): void => assert.ok(Math.abs(value - (at % 3 === 0 ? weight : 0)) < 1e-15));
    assert.ok(Math.hypot(loss.right[0] + 3 * weight, loss.right[1] + 4 * weight) < 1e-14);
  });

  test("has the slope of its cost and the curvature of its barrier", (): void => {
    const h: number = 1e-4;
    for (const [x, y] of [[0, 0], [0.5, -1], [1.2, 1.4], [-1.9, 0.1]] as const) {
      const cost = (u: number, v: number): number => measureRecoveryPixelLoss(u, v, 1e6, 2, 0.3, 0.3).cost;
      const { root: [[a, b], [c, d]], right } = measureRecoveryPixelLoss(x, y, 1e6, 2, 0.3, 0.3);
      // At a loss scale of a million pixels the soft loss is half the square, whose curvature is one.
      const slope: number[] = [(cost(x + h, y) - cost(x - h, y)) / (2 * h), (cost(x, y + h) - cost(x, y - h)) / (2 * h)];
      const scale: number = 1 / (1 - (x * x + y * y) / 4) ** 3;
      assert.ok(Math.abs(a * right[0] + c * right[1] + slope[0]!) < 1e-6 * scale);
      assert.ok(Math.abs(b * right[0] + d * right[1] + slope[1]!) < 1e-6 * scale);
      const bend: number[] = [
        (cost(x + h, y) - 2 * cost(x, y) + cost(x - h, y)) / (h * h),
        (cost(x + h, y + h) - cost(x + h, y - h) - cost(x - h, y + h) + cost(x - h, y - h)) / (4 * h * h),
        (cost(x, y + h) - 2 * cost(x, y) + cost(x, y - h)) / (h * h),
      ];
      [a * a + c * c, a * b + c * d, b * b + d * d].forEach((value: number, at: number): void =>
        assert.ok(Math.abs(value - bend[at]!) < 1e-5 * scale * scale, `${x} ${y} ${value} ${bend[at]}`));
    }
  });
});
