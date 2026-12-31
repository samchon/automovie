import assert from "node:assert/strict";
import { test } from "vitest";

import { createRecoveryMapInput } from "../test/recovery/createRecoveryMapInput";
import { recoveryStereoChart } from "../test/recovery/recoveryStereoChart";
import { measureRecoveryCameraMotion } from "./measureRecoveryCameraMotion";

test("compares ordered support without serializing it and keeps the final tail", (): void => {
  const { seedBudget, seedPolicy } = createRecoveryMapInput();
  const counts: number[] = [];
  for (const size of [8, 16]) {
    const first = Array.from({ length: size }, () => recoveryStereoChart.firstPixel);
    const second = Array.from({ length: size }, () => recoveryStereoChart.secondPixel);
    let serialized: number = 0;
    const indices = new Proxy(Array.from({ length: size }, (_, i) => i), {
      get(target, key, receiver) {
        if (key === "join") serialized += target.length;
        return Reflect.get(target, key, receiver);
      },
    });
    const measure = (support: number[]) => measureRecoveryCameraMotion(
      recoveryStereoChart.fundamental, support, first, second, [recoveryStereoChart.first, recoveryStereoChart.second], seedPolicy, seedBudget,
    );
    const exact = measure(indices);
    assert.ok(exact.pose && exact.supportKept);
    assert.ok(!measure(indices.slice().reverse()).supportKept);
    assert.ok(!measure(indices.slice(1)).supportKept);
    for (let i = 0; i < size / 4; ++i) second[i] = [-5, 105];
    const tail = measure(indices);
    assert.ok(!tail.supportKept && tail.reasons.includes("final-essential-support-changed"));
    assert.ok(tail.p90SymmetricPointLinePx! > seedPolicy.maximumP90ErrorPx);
    assert.ok(tail.reasons.includes("calibrated-pixel-residual"));
    counts.push(serialized);
  }
  assert.deepEqual(counts, [0, 0]);
});
