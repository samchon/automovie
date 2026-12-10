import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { measureHumanTravelClearance } from "./measureHumanTravelClearance";
import { prepareHumanTravelDisc } from "./prepareHumanTravelDisc";

test("a closest passing point between frame ticks supplies the clearance witness", () => {
  const step: number = 1 / 60;
  const radius: number = 0.35;
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const disc = prepareHumanTravelDisc("pillar", radius, (): IAutoMovieVector3 => origin);
  for (const length of [0.6999, 0.7001]) {
    const root = (t: number): IAutoMovieVector3 => ({ x: 2 * (t - step / 2), y: 0, z: length });
    assert.ok([0, step].every((t) => disc.distance(root(t), t) > radius));
    const witness = measureHumanTravelClearance(root, 0, step, step, [disc], radius);
    assert.ok(witness !== undefined);
    assert.equal(witness.time, step / 2);
    assert.deepEqual(witness.point, { x: 0, y: 0, z: length });
    assert.ok(Math.abs(witness.gap - (length - 2 * radius)) < 1e-12);
  }
});

test("moving players use a common clock for the closest relative position", () => {
  const end: number = 0.05;
  const peer = prepareHumanTravelDisc("peer", 0.35, (t): IAutoMovieVector3 => ({ x: -t, y: 0, z: 0 }));
  const root = (t: number): IAutoMovieVector3 => ({ x: t - end, y: 0, z: 0.6999 });
  const witness = measureHumanTravelClearance(root, 0, end, end, [peer], 0.35);
  assert.ok(witness !== undefined);
  assert.ok(Math.abs(witness.time - end / 2) < 1e-12);
  assert.ok(witness.gap < 0);
});
