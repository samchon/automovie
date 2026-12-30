import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareEffectLiveCount } from "./prepareEffectLiveCount";

test.each([128, 256])("prepares only requested ends once across %i births in any seek order", (count): void => {
  const visits = new Uint8Array(count);
  const live = prepareEffectLiveCount({
    birth: (i) => i / count,
    duration: (i) => {
      ++visits[i]!;
      return i % 9 === 0 ? Infinity : (i % 4) * 0.5;
    },
  }, count);
  for (const [first, stop, time] of [
    [count - 3, count, 1], [0, count, 1.5], [7, count - 9, 1],
    [0, count, 2], [0, count, 1], [0, count, 1.5],
  ] as const) {
    let expected: number = 0;
    for (let i: number = first; i < stop; ++i)
      if (i % 9 === 0 || time - i / count < (i % 4) * 0.5) ++expected;
    assert.equal(live(first, stop, time), expected);
    if (first === count - 3) assert.ok(visits.subarray(0, first).every((n) => n === 0));
  }
  assert.ok(visits.every((n) => n <= 1));
});

test("uses the rounded age at both sides of expiry, even across zero and after the storage limit", (): void => {
  for (const [birth, duration] of [[0.2, 0.5], [0.3, 0.7], [-1, 1], [1, 0]] as const) {
    const live = prepareEffectLiveCount({ birth: () => birth, duration: () => duration }, 64);
    for (const time of [-Number.MIN_VALUE, 0, 0.7, 0.7000000000000001, 0.9999999999999999, 1]) {
      if (time < birth) continue;
      const expected: number = time - birth < duration ? 128 : 0;
      assert.equal(live(0, 128, time), expected, `birth ${birth}, duration ${duration}, time ${time}`);
    }
  }
});
