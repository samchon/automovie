import assert from "node:assert/strict";
import { test } from "vitest";

import { mixShares } from "./mixShares";

/** The weight each source ends with when mixed in turn at its share. */
function reached(shares: readonly number[]): number[] {
  const weights: number[] = [];
  shares.forEach((share: number, index: number): void => {
    for (let k: number = 0; k < index; ++k) weights[k]! *= 1 - share;
    weights.push(share);
  });
  return weights;
}

test("a mix in turn holds every source at its own weight", (): void => {
  for (const weights of [[1], [0.75, 0.25], [0.2, 0.3, 0.5], [0, 0, 0.4, 0.6], [0.5, 0, 0.25, 0.25]])
    reached(mixShares(weights)).forEach((weight: number, index: number): void => {
      assert.ok(Math.abs(weight - weights[index]!) < 1e-15, `${weights.join()} at ${index}`);
    });
});

test("two sources keep the second's exact weight", (): void => {
  assert.deepEqual(mixShares([1 - 0.1, 0.1]), [1, 0.1]);
});
