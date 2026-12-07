import { AutoMovieEngineGravity } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { prepareBallisticElevation } from "./prepareBallisticElevation";

describe("prepareBallisticElevation", () => {
  test("launches at 45 degrees over level ground with the range equation's speed", () => {
    // Range d = v^2 / g at 45 degrees, so v = sqrt(g d).
    const d: number = 20;
    const velocity: IAutoMovieVector3 = prepareBallisticElevation(45)(
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 1, z: d },
    )!;
    const speed: number = Math.sqrt(G * d);
    assert.ok(Math.abs(Math.hypot(velocity.x, velocity.y, velocity.z) - speed) <= 1e-12);
    assert.ok(Math.abs(velocity.x) <= 1e-15);
    assert.ok(Math.abs(velocity.y - velocity.z) <= 1e-12);
  });

  test("passes through a raised, off-axis target at the prescribed rise", () => {
    const release: IAutoMovieVector3 = { x: 1, y: 1.5, z: -2 };
    const target: IAutoMovieVector3 = { x: 7, y: 3, z: 6 };
    const velocity: IAutoMovieVector3 = prepareBallisticElevation(35)(
      release,
      target,
    )!;
    const horizontal: number = Math.hypot(velocity.x, velocity.z);
    assert.ok(
      Math.abs(Math.atan2(velocity.y, horizontal) - (35 * Math.PI) / 180) <= 1e-12,
    );
    // The drag-free path reaches the target's horizontal distance (10 m) at
    // t = 10 / |v_h|, at the target's height.
    const t: number = 10 / horizontal;
    assert.ok(Math.abs(release.x + velocity.x * t - target.x) <= 1e-9);
    assert.ok(Math.abs(release.z + velocity.z * t - target.z) <= 1e-9);
    assert.ok(Math.abs(release.y + velocity.y * t - (G * t * t) / 2 - target.y) <= 1e-9);
  });

  test("finds no path to a target straight above or above the rising line", () => {
    const aim = prepareBallisticElevation(30);
    const release: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    assert.equal(aim(release, { x: 0, y: 5, z: 0 }), undefined);
    // tan(30) * 10 is the rising line's height at 10 m.
    const line: number = Math.tan(Math.PI / 6) * 10;
    assert.equal(aim(release, { x: 0, y: line + 1, z: 10 }), undefined);
    assert.notEqual(aim(release, { x: 0, y: line - 1, z: 10 }), undefined);
  });
});

const G: number = AutoMovieEngineGravity.STANDARD;
