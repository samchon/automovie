import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { uprightHumanPropFrame } from "./uprightHumanPropFrame";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const axis = (a: IAutoMovieVector3) => AutoMovieEngineQuaternion.prepareAxisAngle(a);

describe("uprightHumanPropFrame", () => {
  test("keeps the origin and turns the local up onto world up", () => {
    const tilted: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(axis({ x: 1, y: 0, z: 0 })(40), axis(UP)(30));
    const frame: IAutoMovieRigidTransform = { position: { x: 1, y: 2, z: 3 }, rotation: tilted };
    const upright: IAutoMovieRigidTransform = uprightHumanPropFrame(frame);
    assert.equal(upright.position, frame.position);
    assert.ok(AutoMovieEngineVector3.distance(AutoMovieEngineQuaternion.rotateVector(upright.rotation, UP), UP) < 1e-12);
  });

  test("leaves an already upright frame's heading alone", () => {
    const heading: IAutoMovieQuaternion = axis(UP)(70);
    const upright: IAutoMovieRigidTransform = uprightHumanPropFrame({ position: { x: 0, y: 0, z: 0 }, rotation: heading });
    const forward: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
    assert.ok(AutoMovieEngineVector3.distance(
      AutoMovieEngineQuaternion.rotateVector(upright.rotation, forward),
      AutoMovieEngineQuaternion.rotateVector(heading, forward),
    ) < 1e-12);
  });
});
