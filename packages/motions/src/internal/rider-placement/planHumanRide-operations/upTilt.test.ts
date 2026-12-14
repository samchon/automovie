import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { AutoMovieCoreQuaternion } from "@automovie/core";

import { upTilt } from "./upTilt";

const close = (a: number, b: number): boolean => Math.abs(a - b) < 1e-12;
const UP = { x: 0, y: 1, z: 0 };

describe("upTilt", () => {
  it("leaves no tilt in a pure heading", () => {
    const tilt = upTilt(AutoMovieCoreQuaternion.prepareAxisAngle(UP)(70));
    assert.deepEqual(tilt, { x: 0, y: 0, z: 0, w: 1 });
  });

  it("carries the world's up where the whole turn carries it", () => {
    const yaw = AutoMovieCoreQuaternion.prepareAxisAngle(UP)(40);
    const pitch = AutoMovieCoreQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(25);
    const turn = AutoMovieCoreQuaternion.multiply(yaw, pitch);
    const expected = AutoMovieCoreQuaternion.rotateVector(turn, UP);
    const actual = AutoMovieCoreQuaternion.rotateVector(upTilt(turn), UP);
    for (const k of ["x", "y", "z"] as const) assert.ok(close(actual[k], expected[k]), k);
  });

  it("turns about a horizontal axis, so it has no heading of its own", () => {
    const turn = AutoMovieCoreQuaternion.multiply(
      AutoMovieCoreQuaternion.prepareAxisAngle(UP)(-60),
      AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(15),
    );
    assert.ok(close(upTilt(turn).y, 0));
  });
});
