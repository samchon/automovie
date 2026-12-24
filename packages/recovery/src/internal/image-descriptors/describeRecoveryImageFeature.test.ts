import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { describeRecoveryImageFeature } from "./describeRecoveryImageFeature";

describe("describeRecoveryImageFeature", (): void => {
  test("turns and grows with the picture, and does not depend on the light", (): void => {
    const plain: Float64Array = describeAt(0, 1, 1, 0);
    assert.equal(plain.length, 128);
    assert.ok(Math.abs(Math.hypot(...plain) - 1) < 1e-12);
    for (const [turn, grow, light, level] of [[0, 1, 0.4, 0.3], [0.7, 1, 1, 0], [-2.1, 1.5, 0.5, 0.1]] as const) {
      const other: Float64Array = describeAt(turn, grow, light, level);
      const distance: number = Math.hypot(...plain.map((value: number, at: number): number => value - other[at]!));
      // Another subject lies above one half; see the last comparison.
      assert.ok(distance < 0.06, `${distance} after ${turn}, ${grow}`);
    }
    const elsewhere: Float64Array = describeAt(0, 1, 1, 0, 9);
    assert.ok(Math.hypot(...plain.map((value: number, at: number): number => value - elsewhere[at]!)) > 0.5);
  });

  test("puts an even slope into the direction along the feature", (): void => {
    const side: number = 61;
    const ramp: Float32Array = Float32Array.from({ length: side * side }, (_: unknown, at: number): number => (at % side) / side);
    const along: Float64Array = describeRecoveryImageFeature(ramp, side, side, 30, 30, 2, 0)!;
    const across: Float64Array = describeRecoveryImageFeature(ramp, side, side, 30, 30, 2, Math.PI / 2)!;
    for (let at: number = 0; at < 128; at++) {
      assert.equal(along[at]! > 1e-6, at % 8 === 0);
      // A quarter turn of the feature moves the slope back by two of eight.
      assert.equal(across[at]! > 1e-6, at % 8 === 6);
    }
  });

  test("describes a feature at the edge, and none without a slope", (): void => {
    const side: number = 15;
    const picture: Float32Array = Float32Array.from({ length: side * side }, (_: unknown, at: number): number => Math.sin(at));
    assert.ok(Math.abs(Math.hypot(...describeRecoveryImageFeature(picture, side, side, 1, 1, 2, 0)!) - 1) < 1e-12);
    assert.equal(describeRecoveryImageFeature(new Float32Array(side * side).fill(1), side, side, 7, 7, 2, 0), null);
  });

  /** One smooth subject, drawn turned, grown and lit in another way. */
  function describeAt(turn: number, grow: number, light: number, level: number, phase: number = 0): Float64Array {
    const side: number = 121,
      sigma: number = 3 * grow;
    const picture: Float32Array = Float32Array.from({ length: side * side }, (_: unknown, at: number): number => {
      const x: number = ((at % side) - 60) / grow,
        y: number = (Math.floor(at / side) - 60) / grow;
      const u: number = Math.cos(turn) * x + Math.sin(turn) * y,
        v: number = Math.cos(turn) * y - Math.sin(turn) * x;
      return level + light * (Math.sin(u / 7 + phase) * Math.cos(v / 5) + 0.5 * Math.sin((u + 2 * v) / 9 - phase));
    });
    return describeRecoveryImageFeature(picture, side, side, 60, 60, sigma, turn)!;
  }
});
