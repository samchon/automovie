import assert from "node:assert/strict";
import { test } from "vitest";

import { captureTimeDigits } from "./captureTimeDigits";

test("writes a frame rate's seconds apart, and closer seconds with more digits", (): void => {
  const digits = (fps: number, ...seconds: number[]): number =>
    captureTimeDigits(
      seconds.map((second: number) => ({ seconds: second, frame: null })),
      fps,
    );
  assert.equal(digits(30, 1, 2), 3);
  assert.equal(digits(2000, 1, 1.0005), 5);
  assert.equal(digits(0.5, 0, 2), 1);
  assert.equal(digits(30, 1.0001, 1.0002), 4);
  // One second asked for twice is one second.
  assert.equal(digits(30, 1, 1), 3);
});
