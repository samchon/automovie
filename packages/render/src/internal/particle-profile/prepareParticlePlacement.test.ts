import { nclose } from "@automovie/config";
import type { IAutoMovieEffectParticle, IAutoMovieResolvedCamera } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareParticlePlacement } from "./prepareParticlePlacement";

/** A camera ten metres before the origin, turned a quarter about its sight line. */
const CAMERA: IAutoMovieResolvedCamera = {
  position: { x: 0, y: 0, z: 10 },
  rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
};

function place(
  turn: Parameters<typeof prepareParticlePlacement>[1],
  extra: Partial<IAutoMovieEffectParticle>,
): number[] {
  const matrix: number[] = [];
  prepareParticlePlacement(CAMERA, turn)({
    index: 0, position: { x: 0, y: 0, z: 0 }, size: 0.5, opacity: 1, ageRatio: 0,
    velocity: { x: 0, y: 0, z: 0 }, ...extra,
  }, matrix);
  return matrix;
}

function near(actual: readonly number[], expected: readonly number[]): void {
  assert.ok(
    expected.every((value, index) => nclose(actual[index]!, value, 1e-12)),
    JSON.stringify(actual),
  );
}

describe("prepareParticlePlacement", (): void => {
  test("a particle faces the camera unless it states a turn", (): void => {
    const facing: number[] = [0, 0.5, 0, 0, -0.5, 0, 0, 0, 0, 0, 0.5, 0, 0, 0, 0, 1];
    near(place(undefined, { velocity: { x: 3, y: 0, z: 0 } }), facing);
    // One that stands still or flies at the camera has no way to show.
    near(place({ type: "flight", stretch: 1 }, {}), facing);
    near(place({ type: "flight", stretch: 1 }, { velocity: { x: 0, y: 0, z: 4 } }), facing);
  });

  test("a streak stands along its velocity, is longer by its way and shows its face", (): void => {
    near(
      place({ type: "flight", stretch: 0.1 }, { velocity: { x: 0, y: -20, z: 0 } }),
      [-0.5, 0, 0, 0, 0, -2.5, 0, 0, 0, 0, 0.5, 0, 0, 0, 0, 1],
    );
  });

  test("a particle keeps a rotation of its own", (): void => {
    near(
      place({ type: "flight", stretch: 0.1 }, {
        velocity: { x: 0, y: -20, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, position: { x: 1, y: 2, z: 3 },
      }),
      [0.5, 0, 0, 0, 0, 0.5, 0, 0, 0, 0, 0.5, 0, 1, 2, 3, 1],
    );
  });
});
