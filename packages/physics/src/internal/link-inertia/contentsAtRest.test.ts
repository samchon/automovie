import type { IAutoMovieModelProducts } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsLinkInertia } from "../../services/AutoMoviePhysicsLinkInertia";

const fill: IAutoMovieModelProducts.IFill = {
  part: "room",
  share: 0.25,
  channels: [{ id: "a", factor: 0.5 }, { id: "b", factor: -1 }],
  rows: [0, 0.5, 1].map((share) => ({
    share,
    mass: {
      mass: 8 * share,
      centerOfMass: { x: 1.5 * share, y: 0, z: 0 },
      inertia: { x: 4 * share, y: 6 * share, z: 8 * share },
      inertiaRotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  })),
};

test("interpolates mass and principal moments before the parallel-axis shift", () => {
  const parts = AutoMoviePhysicsLinkInertia.atRest({ fill, rests: new Map([["a", 1]]) });
  assert.deepEqual(parts, [
    { ...fill.rows[1]!.mass, mass: 2, inertia: { x: 1, y: 1.5, z: 2 } },
    { ...fill.rows[2]!.mass, mass: 4, inertia: { x: 2, y: 3, z: 4 } },
  ]);
  const combined = AutoMoviePhysicsLinkInertia.combine({ parts });
  assert.equal(combined.mass, 6);
  assert.equal(combined.centre.x, 1.25);
});

test("a single fill row contributes at either end and at an exact channel knot", () => {
  for (const [value, index] of [[1, 0], [-0.25, 1], [-1, 2]] as const)
    assert.deepEqual(
      AutoMoviePhysicsLinkInertia.atRest({ fill, rests: new Map([["b", value]]) }),
      [fill.rows[index]!.mass],
    );
});
