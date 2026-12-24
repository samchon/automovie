import assert from "node:assert/strict";
import { test } from "vitest";
import { checkedWavePhase } from "./checkedWavePhase";

test("returns every finite phase unchanged, signed zero included", () => {
  for (const angle of [0, -0, Math.PI, -1e300, Number.MAX_VALUE])
    assert.equal(Object.is(checkedWavePhase(angle), angle), true);
});

test("throws once the accumulated phase overflows or is NaN", () => {
  for (const angle of [Infinity, -Infinity, NaN])
    assert.throws(() => checkedWavePhase(angle), {
      name: "RangeError",
      message: "The fluid wave phase is unrepresentable.",
    });
});
