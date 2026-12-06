import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { testAffordance } from "../../../../../../tooling/test-runner/src/support/motions/testAffordance";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { ORIGIN } from "../../reference-frames/ORIGIN";
import { UP } from "../../reference-frames/UP";
import { preparePlaced } from "./preparePlaced";

const HALF: number = Math.SQRT1_2;
const SOCKET: IAutoMovieVector3 = { x: 0.01, y: 0.02, z: 0.03 };
const WEAR: IAutoMovieAffordance = testAffordance("wear", "socket", SOCKET);
const POINT: IAutoMovieVector3 = { x: 0.3, y: 1.5, z: 0.1 };
const CROWN: IAutoMovieMotionHumanTrunk.IRegionResult = { point: POINT, normal: UP };

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    AutoMovieEngineVector3.distance(actual, expected) < 1e-12,
    `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

function socketAt(frame: IAutoMovieRigidTransform): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    frame.position,
    AutoMovieEngineQuaternion.rotateVector(frame.rotation, SOCKET),
  );
}

describe("preparePlaced", () => {
  test("turns the aligned wearable about the normal with its socket on the point", () => {
    // A quarter turn about +Y takes +X to -Z and the socket to (0.03, 0.02, -0.01).
    const frame: IAutoMovieRigidTransform = preparePlaced(WEAR)(CROWN, ORIGIN.rotation, 90);
    near(AutoMovieEngineQuaternion.rotateVector(frame.rotation, { x: 1, y: 0, z: 0 }), { x: 0, y: 0, z: -1 });
    near(frame.position, { x: 0.27, y: 1.48, z: 0.11 });
  });

  test("applies the turn after the alignment, about the world normal", () => {
    // Aligned a quarter about +X, +Y lies along +Z; the turn about +Y then
    // carries it to +X.
    const aligned: IAutoMovieQuaternion = { x: HALF, y: 0, z: 0, w: HALF };
    const frame: IAutoMovieRigidTransform = preparePlaced(WEAR)(CROWN, aligned, 90);
    near(AutoMovieEngineQuaternion.rotateVector(frame.rotation, UP), { x: 1, y: 0, z: 0 });
  });

  test("keeps the socket on the point at every turn about a slanted normal", () => {
    const slanted: IAutoMovieMotionHumanTrunk.IRegionResult = {
      point: POINT,
      normal: { x: HALF, y: HALF, z: 0 },
    };
    const place = preparePlaced(WEAR);
    for (const turn of [0, 45, 200, -30])
      near(socketAt(place(slanted, { x: 0, y: 0, z: HALF, w: HALF }, turn)), POINT);
  });
});
