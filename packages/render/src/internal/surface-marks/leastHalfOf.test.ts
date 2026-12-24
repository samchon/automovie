import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { leastHalfOf } from "./leastHalfOf";

const base = {
  id: "solid",
  material: "wood",
  transform: { position: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
};

describe("leastHalfOf", () => {
  it("answers half the least side of every kind of solid", () => {
    assert.equal(leastHalfOf({ ...base, kind: "sphere", radius: 0.5 }), 0.5);
    assert.equal(leastHalfOf({ ...base, kind: "capsule", radius: 0.25, halfLength: 0.125 }), 0.25);
    assert.equal(leastHalfOf({ ...base, kind: "cylinder", radius: 0.25, halfLength: 0.125 }), 0.125);
    assert.equal(leastHalfOf({ ...base, kind: "box", halfExtents: { x: 1, y: 0.25, z: 2 } }), 0.25);
    const points = [[0, 0, 0], [4, 0, 0], [0, 2, 0], [0, 0, 1]];
    assert.equal(
      leastHalfOf({ ...base, kind: "hull", points: points.map(([x, y, z]) => ({ x: x!, y: y!, z: z! })) }),
      0.5,
    );
    assert.equal(
      leastHalfOf({
        ...base,
        kind: "mesh",
        positions: Float64Array.from(points.flat()),
        indices: Uint32Array.of(0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3),
        closed: true,
      }),
      0.5,
    );
  });
});
