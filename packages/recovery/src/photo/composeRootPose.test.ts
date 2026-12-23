import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieRecoveryHumanPhoto } from "./AutoMovieRecoveryHumanPhoto";

test("turns the root of a crane about its mast foot", (): void => {
  const pivot: IAutoMovieVector3 = { x: 3, y: 12, z: 0 };
  const root: IAutoMovieRigidTransform = {
    position: { x: 1, y: 0, z: 2 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  // A quarter turn about y maps (x, y, z) to (z, y, -x).
  const external: IAutoMovieRigidTransform = {
    position: { x: 10, y: 0, z: -5 },
    rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
  };
  const { position, rotation } = AutoMovieRecoveryHumanPhoto.composeRootPose(root, external, pivot);
  // The pivot with the root's shift lies at (4, 12, 2), which turns to
  // (2, 12, -4). Without the pivot it is (-1, 0, -4), and the shift is added.
  const expected: [number, number][] = [
    [position.x, 9], [position.y, 0], [position.z, -9],
    [rotation.x, 0], [rotation.y, Math.SQRT1_2], [rotation.z, 0], [rotation.w, Math.SQRT1_2],
  ];
  for (const [actual, value] of expected) assert.ok(Math.abs(actual - value) <= 1e-14);
});
