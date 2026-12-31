import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { effectValue } from "./effectValue";
import { effectValueFromDomain } from "./effectValueFromDomain";
import { prepareEffectDomain } from "./prepareEffectDomain";

describe("effectValue", () => {
  test("is a deterministic unit value per seed, index and domain", () => {
    const values: number[] = [];
    for (let index: number = 0; index < 256; ++index) {
      const value: number = effectValue(7, index, 3);
      assert.ok(value >= 0 && value < 1);
      assert.equal(effectValue(7, index, 3), value);
      values.push(value);
    }
    // 256 draws from a 32-bit mixer do not repeat and spread over the interval.
    assert.equal(new Set(values).size, 256);
    const mean: number = values.reduce((sum, value) => sum + value, 0) / values.length;
    assert.ok(Math.abs(mean - 0.5) < 0.1, `${mean}`);
  });

  test("changes with each of its inputs and matches pre-mixed domain state bit-for-bit (D2)", () => {
    const base: number = effectValue(1, 2, 3);
    assert.notEqual(effectValue(2, 2, 3), base);
    assert.notEqual(effectValue(1, 3, 3), base);
    assert.notEqual(effectValue(1, 2, 4), base);
    const domainState: number = prepareEffectDomain(7, 0x73697a65);
    for (let index: number = 0; index < 64; ++index)
      assert.ok(
        Object.is(
          effectValueFromDomain(domainState, index),
          effectValue(7, index, 0x73697a65),
        ),
      );
  });
});
