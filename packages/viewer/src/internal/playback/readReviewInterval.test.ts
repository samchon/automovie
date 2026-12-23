import assert from "node:assert/strict";
import { test } from "vitest";
import type { AutoMovieViewerTransport } from "../../transport/AutoMovieViewerTransport";
import { readReviewInterval } from "./readReviewInterval";

const available: AutoMovieViewerTransport.IRange = { start: 2, end: 10 };

test("defaults to the available range in real time and reads signed decimal exponents", (): void => {
  assert.deepEqual(readReviewInterval(new URLSearchParams(), available), {
    start: 2, end: 10, speed: 1,
  });
  assert.deepEqual(
    readReviewInterval(
      new URLSearchParams("start=%2B2e0&end=4e0&speed=.5"),
      available,
    ),
    { start: 2, end: 4, speed: 0.5 },
  );
});

test("reads any positive speed", (): void => {
  for (const speed of [0.001, 0.05, 0.3, 3, 16, 1000])
    assert.equal(
      readReviewInterval(new URLSearchParams({ speed: `${speed}` }), available)
        .speed,
      speed,
    );
});

test("refuses malformed text, foreign bounds and what the film clock cannot play", (): void => {
  for (const [query, reason] of [
    ["start=", /URL start must contain a decimal number/u],
    ["start=abc", /URL start must contain a decimal number/u],
    ["start=0x2", /URL start must contain a decimal number/u],
    ["speed=1x", /URL speed must contain a decimal number/u],
    ["speed=1e999", /URL speed must contain a decimal number/u],
    ["end=1e999", /URL end must contain a decimal number/u],
    ["start=1.999", /must remain inside \[2,10\]/u],
    ["end=11", /must remain inside \[2,10\]/u],
    ["start=5&end=5", /cannot play/u],
    ["start=6&end=5", /cannot play/u],
    ["speed=0", /cannot play/u],
    ["speed=-1", /cannot play/u],
  ] as const)
    assert.throws(
      (): AutoMovieViewerTransport.IInterval =>
        readReviewInterval(new URLSearchParams(query), available),
      reason,
    );
});
