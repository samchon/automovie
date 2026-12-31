import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePatch } from "./preparePatch";

const RADIUS = 0.1;

/** Cubic metres that a ball pushes away at a depth, a cap of the ball. */
const capOf = (depth: number): number => (Math.PI * depth * depth * (3 * RADIUS - depth)) / 3;

const near = (value: number, wanted: number): void =>
  assert.ok(Math.abs(value - wanted) < 1e-12, `${value} instead of ${wanted}`);

test("a ball lies in an even layer as deep as the pressure under its cap bears the push", (): void => {
  // 1000 Pa at 0.01 m, so 100,000 Pa for each metre, and as steep behind the row.
  const wide = preparePatch({ compliance: null, pressed: { area: 0.5, rows: [{ force: 500, depth: 0.01 }], greatest: 0.04 } }, RADIUS);
  for (const depth of [0.002, 0.01, 0.03])
    near(wide(100_000 * capOf(depth)), Math.sqrt(2 * RADIUS * depth));
  near(wide(1e9), Math.sqrt(2 * RADIUS * 0.04));
  assert.equal(wide(0), 0);
});

test("a layer that gives way at one pressure bears by the area alone", (): void => {
  const wide = preparePatch(
    { compliance: null, pressed: { area: 1, rows: [{ force: 1000, depth: 0.01 }, { force: 1000, depth: 0.03 }], greatest: 0.03 } },
    RADIUS,
  );
  // An even pressure bears its area, which is that of the cap over the depth.
  near(wide((1000 * capOf(0.02)) / 0.02), Math.sqrt(2 * RADIUS * 0.02));
});

test("no patch is wider than the ball", (): void => {
  const wide = preparePatch({ compliance: null, pressed: { area: 1, rows: [{ force: 1000, depth: 0.2 }], greatest: 0.3 } }, RADIUS);
  assert.equal(wide(1e6), RADIUS);
  near(wide(5000 * capOf(0.04)), Math.sqrt(2 * RADIUS * 0.04));
});

test("the forward load encloses the inverse on both sides of a pressure plateau", (): void => {
  const wide = preparePatch({ compliance: null, pressed: {
    area: 1, rows: [{ force: 1000, depth: 0.01 }, { force: 1000, depth: 0.02 }, { force: 1500, depth: 0.03 }],
    greatest: 0.04,
  } }, RADIUS);
  for (const depth of [0.005, 0.01, 0.017, 0.02, 0.03, 0.035, 0.04, 0.02, 0.005]) {
    const pressure = depth <= 0.01 ? 1e5 * depth : 1000 + 5e4 * Math.max(0, depth - 0.02);
    const load = pressure * capOf(depth) / depth;
    const radius = Math.sqrt(2 * RADIUS * depth);
    const low = wide(load, "lower"), high = wide(load, "upper");
    near(wide(load), radius);
    assert.ok(low <= radius && high >= radius);
    if (depth < 0.04) assert.ok(high - low < 1e-12);
  }
  assert.ok(wide(1e9, "lower") <= Math.sqrt(2 * RADIUS * 0.04));
  assert.ok(wide(1e9, "upper") >= Math.sqrt(2 * RADIUS * 0.04));
});
