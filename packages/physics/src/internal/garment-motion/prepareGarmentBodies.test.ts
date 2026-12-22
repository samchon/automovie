import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { meshGarmentBody } from "./meshGarmentBody";
import { prepareGarmentBodies } from "./prepareGarmentBodies";

/** A cube of side 2 about the origin. */
const cube = meshGarmentBody({
  id: "cube", material: "", kind: "box", halfExtents: { x: 1, y: 1, z: 1 },
  transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
}, 1);
const at = (x: number): Float64Array => Float64Array.from(cube.points.flatMap((p) => [p.x + x, p.y, p.z]));
const wind = { x: 2, y: 0, z: 0 };

function prepare(share: number) {
  const bodies = prepareGarmentBodies([{ from: 0, count: cube.points.length, indices: cube.indices }], share);
  bodies.place(at(0), null);
  return bodies;
}

describe("prepareGarmentBodies", () => {
  it("tells the points inside a body", () => {
    const { contains } = prepare(0);
    assert.ok(contains({ x: 0.9, y: -0.9, z: 0.9 }));
    assert.ok(!contains({ x: 1.1, y: 0, z: 0 }));
  });

  it("stops the air in the lee only", () => {
    const { shelter } = prepare(0.75);
    assert.ok(nclose(shelter({ x: 2, y: 0, z: 0 }, wind).x, 0.5, 1e-12));
    assert.deepEqual(shelter({ x: -2, y: 0, z: 0 }, wind), wind);
    assert.deepEqual(shelter({ x: 2, y: 1.2, z: 0 }, wind), wind);
  });

  it("stops less where the air passes through less of the body", () => {
    const { shelter } = prepare(1);
    // This ray cuts a corner, half as long as the way from the centre to a face.
    const slant = { x: Math.SQRT1_2, y: Math.SQRT1_2, z: 0 };
    const half = shelter({ x: 3, y: 1 + Math.SQRT1_2 / 2, z: 0 }, slant);
    assert.ok(nclose(half.x / slant.x, 0.5, 1e-12), `${half.x / slant.x}`);
  });

  it("stops the air relative to its own motion", () => {
    const bodies = prepare(1);
    bodies.place(at(0.1), 0.1);
    // Still air blows from the front on a body that moves, and its lee goes with it.
    assert.ok(nclose(bodies.shelter({ x: -2, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }).x, 1, 1e-9));
    assert.deepEqual(bodies.shelter({ x: 3, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }), { x: 0, y: 0, z: 0 });
    // Air that goes with the body is not stopped.
    bodies.place(at(0.3), 0.1);
    assert.ok(nclose(bodies.shelter({ x: 2, y: 0, z: 0 }, wind).x, wind.x, 1e-9));
  });
});
