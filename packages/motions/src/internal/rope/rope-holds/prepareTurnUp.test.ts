import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareTurnUp } from "./prepareTurnUp";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

function close(a: IAutoMovieVector3, b: IAutoMovieVector3): void {
  for (const k of ["x", "y", "z"] as const) assert.ok(Math.abs(a[k] - b[k]) < 1e-12, `${k}: ${a[k]} vs ${b[k]}`);
}

test("takes +Y onto each unit direction", () => {
  const turn = prepareTurnUp();
  for (const to of [
    { x: 1, y: 0, z: 0 },
    { x: 0, y: 0, z: -1 },
    { x: 0.6, y: 0.8, z: 0 },
    { x: -0.48, y: -0.6, z: 0.64 },
  ])
    close(AutoMovieEngineQuaternion.rotateVector(turn(to), UP), to);
});

test("turns about an axis perpendicular to both, the shortest arc", () => {
  const q = prepareTurnUp()({ x: 1, y: 0, z: 0 });
  // A quarter turn about −Z: w = cos 45°.
  assert.ok(Math.abs(q.w - Math.SQRT1_2) < 1e-12 && Math.abs(q.z + Math.SQRT1_2) < 1e-12);
});

test("leaves +Y unturned and half-turns −Y about +X", () => {
  const turn = prepareTurnUp();
  assert.deepEqual(turn(UP), AutoMovieEngineQuaternion.identity());
  const down = turn({ x: 0, y: -1, z: 0 });
  assert.ok(Math.abs(down.x) > 1 - 1e-12 && Math.abs(down.w) < 1e-12);
});
