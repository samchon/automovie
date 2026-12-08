import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";

import { prepareHumanToolTurn } from "./prepareHumanToolTurn";

describe("prepareHumanToolTurn", () => {
  test("orbits the grip around the pivot about an unnormalized axis and composes the hand rotation", () => {
    const pose = {
      grip: { x: 1, y: 1, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
    const about = { x: 1, y: 0, z: 0 };
    // Unnormalized +X axis (length 3). Right-handed +90 deg about +X sends (0, 1, 0) to (0, 0, 1).
    const turn = prepareHumanToolTurn(pose, { x: 3, y: 0, z: 0 }, about);
    const turned = turn(90);
    assert.ok(AutoMovieEngineVector3.distance(turned.grip, { x: 1, y: 0, z: 1 }) < 1e-12);
    // Distance from pivot is conserved for any angle.
    const arbitrary = turn(37);
    assert.ok(
      Math.abs(
        AutoMovieEngineVector3.distance(arbitrary.grip, about) -
          AutoMovieEngineVector3.distance(pose.grip, about),
      ) < 1e-12,
    );
    // Rotation matches +90 deg about +X.
    const movedUp = AutoMovieEngineQuaternion.rotateVector(turned.rotation, { x: 0, y: 1, z: 0 });
    assert.ok(AutoMovieEngineVector3.distance(movedUp, { x: 0, y: 0, z: 1 }) < 1e-12);
  });
});
