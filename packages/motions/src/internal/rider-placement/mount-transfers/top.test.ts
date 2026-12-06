import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { SeatBox } from "./SeatBox";
import { top } from "./top";

describe("top", () => {
  const halfWidth: number = 0.2;
  const depth: number = 0.5;
  const shape: SeatBox = {
    id: "deck",
    material: "leather",
    kind: "box",
    halfExtents: { x: halfWidth, y: 0.05, z: depth / 2 },
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  // The named seat frame: the upper face at y = 0, its front edge at z = 0,
  // the face running back to z = -depth.
  const matched: IAutoMovieRigidTransform = {
    position: { x: 0, y: -0.05, z: -depth / 2 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };

  test("admits a box whose upper face spans the named seat", () => {
    assert.equal(top(matched, shape, halfWidth, depth), true);
  });

  test("admits the same face turned a half turn about the vertical", () => {
    const turned: IAutoMovieRigidTransform = { ...matched, rotation: { x: 0, y: 1, z: 0, w: 0 } };
    assert.equal(top(turned, shape, halfWidth, depth), true);
  });

  test("rejects a face above, behind or wider than the named seat", () => {
    const at = (x: number, y: number, z: number): IAutoMovieRigidTransform => ({
      ...matched,
      position: { x: matched.position.x + x, y: matched.position.y + y, z: matched.position.z + z },
    });
    assert.equal(top(at(0, 1e-6, 0), shape, halfWidth, depth), false);
    assert.equal(top(at(0, 0, -1e-6), shape, halfWidth, depth), false);
    assert.equal(top(at(1e-6, 0, 0), shape, halfWidth, depth), false);
    assert.equal(top(matched, shape, halfWidth + 1e-6, depth), false);
    assert.equal(top(matched, shape, halfWidth, depth + 1e-6), false);
  });

  test("rejects a tilted face", () => {
    const angle: number = 1e-6;
    const tilted: IAutoMovieRigidTransform = {
      ...matched,
      rotation: { x: Math.sin(angle / 2), y: 0, z: 0, w: Math.cos(angle / 2) },
    };
    assert.equal(top(tilted, shape, halfWidth, depth), false);
  });

  test("admits roundoff that scales with the seat's coordinates", () => {
    const far: IAutoMovieRigidTransform = {
      ...matched,
      position: { x: 0, y: -0.05 + 1e-14, z: -depth / 2 },
    };
    assert.equal(top(far, shape, halfWidth, depth), true);
  });
});
