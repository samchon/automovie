import assert from "node:assert/strict";
import { test } from "vitest";

import { NamedView } from "./NamedView";
import { viewAngles } from "./viewAngles";

test("the drawing library publishes a place of its own for every named view", () => {
  const places: string[] = NamedView.NAMES.map((name: NamedView.Name): string => {
    const { azimuth, elevation }: viewAngles.IAngles = viewAngles(name);
    assert.ok(Number.isFinite(azimuth) && Math.abs(elevation) <= 90, name);
    return `${azimuth} ${elevation}`;
  });
  assert.equal(new Set(places).size, NamedView.NAMES.length);
  assert.deepEqual(viewAngles("right"), { azimuth: 90, elevation: 0 }, "the right is +X");
});
