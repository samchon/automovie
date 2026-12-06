import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanBoneSurfaceFrame } from "./prepareHumanBoneSurfaceFrame";

function equalVector(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert(
    Math.hypot(
      actual.x - expected.x,
      actual.y - expected.y,
      actual.z - expected.z,
    ) < 1e-12,
  );
}

test("picks a stable tangent when forward is parallel to the outward normal", (): void => {
  const read = prepareHumanBoneSurfaceFrame({
    bone: "head",
    point: { x: 1, y: 0, z: 0 },
    normal: { x: 0, y: 1, z: 0 },
    forward: { x: 0, y: 1, z: 0 },
  });
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const bone: IAutoMovieResolvedBone = {
    bone: "head",
    localRotation: identity,
    worldPosition: { x: 3, y: 5, z: 7 },
    worldRotation: identity,
  };

  const initial = read(bone);
  equalVector(initial.position, { x: 4, y: 5, z: 7 });
  // World +Z is the tangent fallback when the outward normal is +Y.
  equalVector(
    AutoMovieEngineQuaternion.rotateVector(initial.rotation, { x: 1, y: 0, z: 0 }),
    { x: 0, y: 0, z: 1 },
  );
  equalVector(
    AutoMovieEngineQuaternion.rotateVector(initial.rotation, { x: 0, y: 1, z: 0 }),
    { x: 0, y: 1, z: 0 },
  );

  initial.position.x = -100;
  const turned = read({
    ...bone,
    worldRotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
  });
  equalVector(turned.position, { x: 3, y: 5, z: 6 });
  equalVector(
    AutoMovieEngineQuaternion.rotateVector(turned.rotation, { x: 1, y: 0, z: 0 }),
    { x: 1, y: 0, z: 0 },
  );
  equalVector(read(bone).position, { x: 4, y: 5, z: 7 });
});
