import assert from "node:assert/strict";
import { test } from "vitest";

import { recoveryStereoChart } from "../test/recovery/recoveryStereoChart";
import { countRecoveryTurnedPairs } from "./countRecoveryTurnedPairs";

test("counts the points a turn explains without writing a transfer array", (): void => {
  const counts: number[] = [];
  for (const size of [8, 16]) {
    const pixels = Array.from({ length: size }, (_, i): [number, number] =>
      [2 + i % 4, (i * 7) % 5 - 1]);
    let slots: number = 0;
    const first = new Proxy(pixels, {
      get(target, key, receiver) {
        // Native array transformations allocate their result through the species.
        if (key === "constructor") slots += size;
        return Reflect.get(target, key, receiver);
      },
    });
    const result = countRecoveryTurnedPairs(first, pixels, [recoveryStereoChart.first, recoveryStereoChart.first], 1e-9, 64);
    assert.equal(result?.count, size);
    counts.push(slots);
    assert.equal(countRecoveryTurnedPairs(pixels, pixels, [recoveryStereoChart.first, recoveryStereoChart.first], -1, 64)?.count, 0);
  }
  // Only the input rays of the fit may need one array per view.
  assert.ok(counts.every((slots, i) => slots <= [8, 16][i]!), String(counts));
});
