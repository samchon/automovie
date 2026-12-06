import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { collisionCrossing } from "./collisionCrossing";

const a: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const b: IAutoMovieVector3 = { x: 1, y: 1, z: 0 };
const c: IAutoMovieVector3 = { x: 1, y: 0, z: 1 };

test("signs a crossing of the plus-x ray by the triangle's winding", () => {
  assert.equal(collisionCrossing(a, b, c, { x: 0, y: 0.25, z: 0.25 }), 1);
  assert.equal(collisionCrossing(a, c, b, { x: 0, y: 0.25, z: 0.25 }), -1);
});

test("finds no crossing past the triangle or outside its shadow", () => {
  assert.equal(collisionCrossing(a, b, c, { x: 2, y: 0.25, z: 0.25 }), 0);
  assert.equal(collisionCrossing(a, b, c, { x: 0, y: 2, z: 2 }), 0);
});

test("cannot decide a ray through an edge or products that leave the normal range", () => {
  assert.equal(collisionCrossing(a, b, c, { x: 0, y: 0.5, z: 0 }), undefined);
  assert.equal(
    collisionCrossing(
      { x: 1, y: 1e-200, z: 1e-200 },
      { x: 1, y: 2e-200, z: 1e-200 },
      { x: 1, y: 1e-200, z: 2e-200 },
      { x: 0, y: 0, z: 0 },
    ),
    undefined,
  );
});
