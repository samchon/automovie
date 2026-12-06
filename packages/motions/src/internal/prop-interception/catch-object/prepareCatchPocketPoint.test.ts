import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareCatchPocketPoint } from "./prepareCatchPocketPoint";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

test("places a bare hand at its palm's target", () => {
  const back: IAutoMovieVector3 = { x: 1, y: 2, z: 3 };
  assert.equal(prepareCatchPocketPoint(undefined)(back, IDENTITY), back);
});

test("moves a gloved hand back by its pocket turned with the palm", () => {
  const at = prepareCatchPocketPoint({ x: 0, y: 0, z: 0.02 });
  const back: IAutoMovieVector3 = { x: 1, y: 1, z: 1 };
  const unturned: IAutoMovieVector3 = at(back, IDENTITY);
  assert.ok(Math.abs(unturned.x - 1) < 1e-12 && Math.abs(unturned.z - 0.98) < 1e-12);
  // A quarter turn about +Y carries the pocket's +Z offset onto +X.
  const quarter: IAutoMovieQuaternion = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
  const turned: IAutoMovieVector3 = at(back, quarter);
  assert.ok(Math.abs(turned.x - 0.98) < 1e-12, `x ${turned.x}`);
  assert.ok(Math.abs(turned.y - 1) < 1e-12, `y ${turned.y}`);
  assert.ok(Math.abs(turned.z - 1) < 1e-12, `z ${turned.z}`);
});
