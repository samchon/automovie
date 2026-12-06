import type { IAutoMovieFormationBounds, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { boundsRadius } from "./boundsRadius";

test("reaches the farthest corner from the centroid", () => {
  const bounds: IAutoMovieFormationBounds = {
    min: { x: -1, y: 0, z: -2 },
    max: { x: 3, y: 0, z: 2 },
  };
  const centroid: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  // The (3, 0, +-2) corners: sqrt(9 + 4).
  assert.ok(Math.abs(boundsRadius(bounds, centroid) - Math.sqrt(13)) < 1e-12);
});

test("never falls below one centimetre", () => {
  const point: IAutoMovieVector3 = { x: 5, y: 1, z: 5 };
  assert.equal(boundsRadius({ min: point, max: point }, point), 0.01);
});
