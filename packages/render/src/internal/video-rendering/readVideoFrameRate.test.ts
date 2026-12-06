import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { readVideoFrameRate } from "./readVideoFrameRate";

void test("keeps integer, decimal and NTSC inputs on their own rational clocks", () => {
  assert.deepEqual(readVideoFrameRate(30), [30, 1]);
  assert.deepEqual(readVideoFrameRate(24), [24, 1]);
  assert.deepEqual(readVideoFrameRate(0.5), [1, 2]);
  assert.deepEqual(readVideoFrameRate(29.97), [2997, 100]);
  assert.deepEqual(readVideoFrameRate(30_000 / 1001), [30_000, 1001]);
});

void test("refuses numeric clocks outside a positive representable encoder rate", () => {
  assert.throws(() => readVideoFrameRate(2_147_483_651), /exceeds FFmpeg's range/u);
  assert.throws(() => readVideoFrameRate(0), /no positive FFmpeg representation/u);
});
