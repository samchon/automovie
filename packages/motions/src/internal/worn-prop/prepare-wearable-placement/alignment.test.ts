import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { testAffordance } from "../../../../../../tooling/test-runner/src/support/motions/testAffordance";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { UP } from "../../reference-frames/UP";
import { ZERO } from "../../reference-frames/ZERO";
import { alignment } from "./alignment";

const DEG: number = Math.PI / 180;
const FRONT: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/** A wear socket turned `degrees` about +X, its `+Y` tipped toward `+Z`. */
function socket(degrees: number): IAutoMovieAffordance {
  const half: number = (degrees * DEG) / 2;
  return testAffordance("wear", "socket", ZERO, {
    x: Math.sin(half),
    y: 0,
    z: 0,
    w: Math.cos(half),
  });
}

/** The unit part of `v` square to the unit `axis`. */
function square(v: IAutoMovieVector3, axis: IAutoMovieVector3): IAutoMovieVector3 {
  return AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(
      v,
      AutoMovieEngineVector3.scale(axis, AutoMovieEngineVector3.dot(v, axis)),
    ),
  );
}

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    AutoMovieEngineVector3.distance(actual, expected) < 1e-9,
    `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

/**
 * The rotation lays the socket's `+Y` on the region's inward normal and the
 * wearable's `front`, square to the socket, on the world `target` square to
 * the normal.
 */
function lays(
  wear: IAutoMovieAffordance,
  normal: IAutoMovieVector3,
  yaw: number,
  front: IAutoMovieVector3,
  target: IAutoMovieVector3,
): IAutoMovieQuaternion {
  const at: IAutoMovieMotionHumanTrunk.IRegionResult = { point: ZERO, normal };
  const rotation: IAutoMovieQuaternion = alignment(wear)(at, yaw);
  const into: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(wear.frame.rotation, UP);
  const inward: IAutoMovieVector3 = AutoMovieEngineVector3.scale(normal, -1);
  near(AutoMovieEngineQuaternion.rotateVector(rotation, into), inward);
  near(AutoMovieEngineQuaternion.rotateVector(rotation, square(front, into)), square(target, inward));
  return rotation;
}

describe("alignment", () => {
  test("turns a cap's front to the body's forward on the crown", () => {
    // A socket whose +Y is the cap's own +Y, worn down onto an upward crown.
    lays(socket(0), UP, 0, FRONT, FRONT);
    // A quarter yaw turns the body's forward to +X.
    lays(socket(0), UP, 90, FRONT, { x: 1, y: 0, z: 0 });
  });

  test("turns a badge's +Y to the world's up whatever the yaw", () => {
    // A socket whose +Y is the badge's +Z, worn into a forward-facing chest.
    const ahead: IAutoMovieQuaternion = lays(socket(90), FRONT, 0, UP, UP);
    const turned: IAutoMovieQuaternion = lays(socket(90), FRONT, 137, UP, UP);
    assert.ok(Math.abs(AutoMovieEngineQuaternion.dot(ahead, turned)) > 1 - 1e-12);
  });

  test("names the front by the socket's tip toward Z, past 0.9 of it", () => {
    // On a side region, sin 63 degrees = 0.891 keeps Z as the front, and
    // sin 65 degrees = 0.906 takes +Y and the world's up instead.
    const side: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
    lays(socket(63), side, 0, FRONT, FRONT);
    lays(socket(65), side, 0, UP, UP);
  });
});
