import assert from "node:assert/strict";
import { test } from "vitest";

import { readDampingRatio } from "./readDampingRatio";

/** Let a body of one kilogram run with one metre per second into a spring of one newton per metre, and read how fast it leaves. */
function leave(ratio: number): number {
  let [place, speed]: [number, number] = [0, 1];
  const step: number = 1 / 10_000;
  for (;;) {
    // The rule of the middle point.
    const [half, quick]: [number, number] = [place + (step / 2) * speed, speed - (step / 2) * (place + 2 * ratio * speed)];
    place += step * quick;
    speed -= step * (half + 2 * ratio * quick);
    if (place + 2 * ratio * speed <= 0) return -speed;
  }
}

test("a damped spring returns the share of the speed that is asked for", (): void => {
  for (const share of [0.9, 0.5, 0.2, Math.exp(-2), 0.05]) {
    const found: number = leave(readDampingRatio(share));
    assert.ok(Math.abs(found - share) < 1e-3, `${found} instead of ${share}`);
  }
  assert.equal(readDampingRatio(1), 0);
  assert.ok(leave(readDampingRatio(0)) < 0.032, "as good as nothing");
});
