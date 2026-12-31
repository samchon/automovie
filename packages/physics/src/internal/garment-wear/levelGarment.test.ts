import { AutoMovieGeometryGarmentPlacement, AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieGarmentCut, IAutoMovieGarmentTopology } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { levelGarment } from "./levelGarment";

const flat = [{ x: 0, y: 0 }, { x: 0.02, y: 0 }, { x: 0.02, y: 0.01 }, { x: 0, y: 0.01 }];
const topology: IAutoMovieGarmentTopology = {
  flat, panels: flat.map(() => "cuff"), particles: [0, 1, 2, 3], masses: [1, 1, 1, 1],
  indices: [0, 1, 2, 0, 2, 3], seams: [], rims: [{ particles: [0, 1, 2, 3], names: ["mouth", "free", "free", "free"] }],
};
const pattern: IAutoMovieGarmentCut["pattern"] = {
  panels: [{ id: "cuff", grain: { x: 0, y: 1 }, edges: [{ id: "rim", points: flat.slice(0, 2), allowance: 0, opening: "mouth" }] }],
};
/** A part that lies level along `+X`, two metres up. */
const limb: AutoMovieGeometryGarmentPlacement.IGarmentRing = AutoMovieGeometryGarmentPlacement.prepareGarmentRing({
  points: [{ x: 0.6, y: 2.1, z: 0 }, { x: 0.6, y: 1.9, z: 0.1 }, { x: 0.6, y: 1.9, z: -0.1 }],
  line: [{ x: 0.5, y: 2, z: 0 }, { x: 0.7, y: 2, z: 0 }], front: { x: 0, y: 1, z: 0 },
})!;

test("an opening round a part is held across its line, and its band on the side where it starts", (): void => {
  for (const way of [1, -1]) {
    const cut = { pattern, holds: [{ opening: "mouth", around: "limb", level: 0.05, depth: 0.01 }] };
    const places: Float64Array = Float64Array.from(flat.flatMap(({ x, y }) => [0.55 + way * y, 2.1, x]));
    let frames: number = 0;
    const counted: AutoMovieGeometryGarmentPlacement.IGarmentRing = {
      ...limb,
      frame(level) { ++frames; return limb.frame(level); },
    };
    const levels = levelGarment(cut, topology, 9, { rings: new Map([["limb", counted]]), places });
    assert.equal(frames, 1);
    assert.deepEqual(levels.map(({ particle }) => particle).sort(), [0, 1, 2, 3]);
    for (const { particle, height, up } of levels) {
      assert.ok(AutoMovieGeometryMath.hypot(up!.x - 1, up!.y, up!.z) < 1e-12);
      assert.ok(Math.abs(height - (particle < 2 ? 0.55 : 0.55 + way * 0.01)) < 1e-12, `${particle} at ${height}`);
    }
    assert.deepEqual(levelGarment(cut, topology, 9, { rings: new Map(), places }), []);
    assert.equal(frames, 1);
  }
});

test("an opening round no part is held at the height of its support", (): void => {
  const cut = { pattern, holds: [{ opening: "mouth", depth: 0.01 }] };
  assert.deepEqual(
    levelGarment(cut, topology, 9).map(({ particle, height, up }) => [particle, height, up]).sort(),
    [[0, 9, undefined], [1, 9, undefined], [2, 8.99, undefined], [3, 8.99, undefined]],
  );
});
