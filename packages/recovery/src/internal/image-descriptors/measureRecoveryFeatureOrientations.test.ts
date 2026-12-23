import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { measureRecoveryFeatureOrientations } from "./measureRecoveryFeatureOrientations";

describe("measureRecoveryFeatureOrientations", (): void => {
  test("reads the direction in which an even slope rises", (): void => {
    for (const angle of [0, 0.4, 1.9, -2.6, Math.PI]) {
      const [found, ...others] = measure((x: number, y: number): number => Math.cos(angle) * x + Math.sin(angle) * y);
      assert.equal(others.length, 0);
      // All slopes fall into one bin of ten degrees.
      const turn: number = Math.abs(found! - angle) % (2 * Math.PI);
      assert.ok(Math.min(turn, 2 * Math.PI - turn) <= Math.PI / 36 + 1e-6, `${found} for ${angle}`);
    }
  });

  test("gives two orientations where two slopes are equally strong, and none without a slope", (): void => {
    // A roof rises towards its ridge from both sides.
    const roof: number[] = measure((x: number): number => -Math.abs(x)).sort((a: number, b: number): number => a - b);
    assert.equal(roof.length, 2);
    assert.ok(Math.abs(roof[0]!) < 1e-6);
    assert.ok(Math.abs(roof[1]! - Math.PI) < 1e-6);
    assert.deepEqual(measure((): number => 0.5), []);
  });

  function measure(height: (x: number, y: number) => number): number[] {
    const side: number = 31;
    return measureRecoveryFeatureOrientations(
      Float32Array.from({ length: side * side }, (_: unknown, at: number): number => height((at % side) - 15, Math.floor(at / side) - 15)),
      side, side, 15, 15, 2,
    );
  }
});
