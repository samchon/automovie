import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { AutoMovieViewerTransport } from "../../transport/AutoMovieViewerTransport";
import { readReviewInterval } from "./readReviewInterval";

const available: AutoMovieViewerTransport.IRange = { start: 2, end: 10 };

test("defaults within the available range and admits signed decimal exponents", () => {
  assert.deepEqual(
    readReviewInterval(new URLSearchParams(), available),
    { start: 2, end: 10, speed: 1 },
  );
  assert.deepEqual(
    readReviewInterval(
      new URLSearchParams("start=%2B2e0&end=4e0&speed=.5"),
      available,
    ),
    { start: 2, end: 4, speed: 0.5 },
  );
});

test("uses the host's speed list while allowing its exact range endpoints", () => {
  assert.deepEqual(
    readReviewInterval(new URLSearchParams("start=2&end=10&speed=2"), available, [2]),
    { start: 2, end: 10, speed: 2 },
  );
  assert.throws(
    () => readReviewInterval(new URLSearchParams(), available, [2]),
    /a speed of 2/u,
  );
});

test("refuses malformed text separately from invalid bounds and speeds", () => {
  for (const [query, reason] of [
    ["start=", /URL start must contain a decimal number/u],
    ["start=abc", /URL start must contain a decimal number/u],
    ["start=0x2", /URL start must contain a decimal number/u],
    ["speed=1x", /URL speed must contain a decimal number/u],
    ["start=1.999", /2 <= start < end <= 10/u],
    ["end=1e999", /2 <= start < end <= 10/u],
    ["end=11", /2 <= start < end <= 10/u],
    ["start=5&end=5", /2 <= start < end <= 10/u],
    ["start=6&end=5", /2 <= start < end <= 10/u],
    ["speed=2", /a speed of 0.25, 0.5, 1/u],
  ] as const)
    assert.throws(
      () => readReviewInterval(new URLSearchParams(query), available),
      reason,
    );
});
