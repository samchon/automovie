import { AutoMovieEnginePhysics } from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { ISeatedAnkleCrossShape } from "../ISeatedAnkleCrossShape";
import { upperSurface } from "./upperSurface";

describe("upperSurface", () => {
  const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  // The surface search stops within 0.05 mm.
  const PRECISION: number = 0.00005;
  const sphere = (centre: IAutoMovieVector3, radius: number): ISeatedAnkleCrossShape => {
    const shape = {
      kind: "sphere" as const,
      id: `ball${centre.y}`,
      material: "skin",
      radius,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
    };
    const pose = { position: centre, rotation: IDENTITY };
    return {
      bone: "leftUpperLeg",
      slot: 0,
      pose,
      shape,
      bounds: AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape)(pose),
    };
  };

  test("finds a sphere's top over its centre, facing up", () => {
    const top = upperSurface([sphere({ x: 0, y: 0.5, z: 0 }, 0.1)], { x: 0, y: 0, z: 0 })!;
    assert.ok(Math.abs(top.y - 0.6) <= 2 * PRECISION, `${top.y}`);
    assert.ok(top.normal.y > 0.999);
  });

  test("finds the sphere's height off centre by its circle", () => {
    // At 0.06 m from the axis a 0.1 m sphere stands 0.08 m above its centre.
    const top = upperSurface([sphere({ x: 0, y: 0.5, z: 0 }, 0.1)], { x: 0.06, y: 0, z: 0 })!;
    assert.ok(Math.abs(top.y - 0.58) <= 2 * PRECISION, `${top.y}`);
    assert.ok(top.normal.y > 0 && top.normal.x > 0);
  });

  test("takes the highest of several shapes over the station", () => {
    const top = upperSurface(
      [sphere({ x: 0, y: 0.5, z: 0 }, 0.1), sphere({ x: 0, y: 0.45, z: 0 }, 0.3)],
      { x: 0, y: 0, z: 0 },
    )!;
    assert.ok(Math.abs(top.y - 0.75) <= 2 * PRECISION, `${top.y}`);
  });

  test("has no surface for a station outside every shape's footprint", () => {
    assert.equal(upperSurface([sphere({ x: 0, y: 0.5, z: 0 }, 0.1)], { x: 0.2, y: 0, z: 0 }), undefined);
    assert.equal(upperSurface([], { x: 0, y: 0, z: 0 }), undefined);
  });
});
