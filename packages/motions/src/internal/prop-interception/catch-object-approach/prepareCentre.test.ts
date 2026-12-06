import { AutoMovieEngineGravity } from "@automovie/engine";
import type { IAutoMovieMotionHumanThrowObjectLaunch } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareCentre } from "./prepareCentre";

const launch = {
  point: { x: 0, y: 1, z: 0 },
  velocity: { x: 2, y: 5, z: 0 },
} as unknown as IAutoMovieMotionHumanThrowObjectLaunch.ILaunch;

test("holds the centre at the release point, offset, until the release", () => {
  const centre = prepareCentre(launch, 1, { x: 0, y: 0.1, z: 0 });
  for (const t of [0, 0.5, 1]) {
    const at = centre(t);
    assert.ok(Math.abs(at.x) < 1e-12 && Math.abs(at.y - 1.1) < 1e-12 && Math.abs(at.z) < 1e-12, `${t} s`);
  }
});

test("follows the drag-free path from the release, offset", () => {
  const centre = prepareCentre(launch, 1, { x: 0, y: 0.1, z: 0 });
  // Half a second after release: x = 2 × 0.5, y = 1 + 5 × 0.5 + g × 0.5² / 2.
  const at = centre(1.5);
  const g: number = AutoMovieEngineGravity.DOWN.y;
  assert.ok(Math.abs(at.x - 1) < 1e-9, `x ${at.x}`);
  assert.ok(Math.abs(at.y - (1 + 2.5 + (g * 0.25) / 2 + 0.1)) < 1e-9, `y ${at.y}`);
  assert.ok(Math.abs(at.z) < 1e-12);
});
