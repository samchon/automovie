import assert from "node:assert/strict";
import { test } from "vitest";

import { NamedView } from "./NamedView";
import { viewAngles } from "./viewAngles";

test("maps every button to its published side without sharing the returned object", () => {
  const expected = {
    "three-quarter": [45, 20], front: [0, 0], right: [90, 0],
    back: [180, 0], left: [270, 0], top: [0, 90],
  } as const;
  for (const name of NamedView.NAMES) {
    const [azimuth, elevation] = expected[name];
    const first = viewAngles(name);
    first.azimuth = -1;
    assert.deepEqual(viewAngles(name), { azimuth, elevation });
  }
});

test("the drawing library publishes a place of its own for every named view", () => {
  const places: string[] = NamedView.NAMES.map((name: NamedView.Name): string => {
    const { azimuth, elevation }: viewAngles.IAngles = viewAngles(name);
    assert.ok(Number.isFinite(azimuth) && Math.abs(elevation) <= 90, name);
    return `${azimuth} ${elevation}`;
  });
  assert.equal(new Set(places).size, NamedView.NAMES.length);
  assert.deepEqual(viewAngles("right"), { azimuth: 90, elevation: 0 }, "the right is +X");
});
