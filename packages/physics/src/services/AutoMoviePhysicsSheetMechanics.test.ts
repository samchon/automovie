import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsSheetMechanics as Sheet } from "./AutoMoviePhysicsSheetMechanics";

test("all loads set the bending length but only distributed loads add to areal density", () => {
  const mass: number = 1;
  assert.equal(Sheet.cellLength({
    mass, carried: 3, forms: [{ area: 0.5 }, { area: 1.5 }], gravity: 10, bend: 20,
  }), 0.5);
  assert.equal(Sheet.density({
    mass,
    spread: 0.5,
    points: [{ x: 0, y: 0, z: 0 }, { x: 4, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }],
    triangles: Uint32Array.of(0, 1, 2),
  }), 0.75);
});
