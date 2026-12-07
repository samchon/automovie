import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEnginePhysics } from "@automovie/engine";
import type { IAutoMoviePhysicalShape, IAutoMovieVector3 } from "@automovie/interface";

import type { ISeatedAnkleCrossShape } from "./ISeatedAnkleCrossShape";
import { fitSeatedAnkleCrossSweep } from "./fitSeatedAnkleCrossSweep";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

function sphere(id: string, radius: number): IAutoMoviePhysicalShape {
  return {
    id,
    kind: "sphere",
    material: "skin",
    radius,
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
  };
}

function placed(slot: number, shape: IAutoMoviePhysicalShape, position: IAutoMovieVector3): ISeatedAnkleCrossShape {
  const pose = { position, rotation: IDENTITY };
  return {
    bone: "leftUpperLeg",
    slot,
    shape,
    pose,
    bounds: AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape)(pose),
  };
}

describe("fitSeatedAnkleCrossSweep", () => {
  test("returns the contact-normal projected gap without calling exact distance when separation exceeds sweep", () => {
    const fixedShape = sphere("thigh", 0.1);
    const movingShape = sphere("ankle", 0.05);
    const carrying = [placed(0, fixedShape, { x: 0, y: 0, z: 0 })];
    let exactCalls: number = 0;
    const distances = [
      [
        (): number => {
          ++exactCalls;
          return 0.42;
        },
      ],
    ];
    const clearance = fitSeatedAnkleCrossSweep(
      carrying,
      [movingShape],
      { x: 0, y: 1, z: 0 },
      distances,
    );
    // Moving sphere centered at y = 0.5 has min y = 0.45 vs fixed max y = 0.1 => gap = 0.35 > sweep 0.1.
    const far = clearance(0, placed(0, movingShape, { x: 0, y: 0.5, z: 0 }), 0.1);
    assert.ok(Math.abs(far - 0.35) < 1e-12);
    assert.equal(exactCalls, 0);

    // Within sweep bound (y = 0.2 => gap 0.05 <= sweep 0.2), falls through to exact pair distance.
    const near = clearance(0, placed(0, movingShape, { x: 0, y: 0.2, z: 0 }), 0.2);
    assert.equal(near, 0.42);
    assert.equal(exactCalls, 1);
  });
});
