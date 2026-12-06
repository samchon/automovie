import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { offset } from "./seated/offset";
import { prepareSocket } from "./seated/prepareSocket";
import { prepareSeatedRoot } from "./prepareSeatedRoot";

describe("prepareSeatedRoot", () => {
  test("puts the seat socket on every point under its fixed heading", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const socketOf = prepareSocket(body);
    for (const heading of [
      { yaw: 0, pitch: 0, roll: 0 },
      { yaw: 120, pitch: 15, roll: -5 },
    ]) {
      const rootOf = prepareSeatedRoot(body, heading);
      for (const at of [
        { x: 0, y: 0.45, z: 0 },
        { x: -2, y: 0.7, z: 3.5 },
      ]) {
        const posture: IAutoMovieMotionHumanPosture = {
          root: rootOf(at),
          ...heading,
          joints: {},
          limbs: {},
        };
        const socket: IAutoMovieVector3 = socketOf(posture);
        assert.ok(Math.abs(socket.x - at.x) < 1e-12);
        assert.ok(Math.abs(socket.y - at.y) < 1e-12);
        assert.ok(Math.abs(socket.z - at.z) < 1e-12);
      }
    }
  });

  test("translates the root one for one with the socket point", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("f-small");
    const rootOf = prepareSeatedRoot(body, { yaw: 30, pitch: 0, roll: 0 });
    const a: IAutoMovieVector3 = rootOf({ x: 0, y: 0.4, z: 0 });
    const b: IAutoMovieVector3 = rootOf({ x: 0.25, y: 0.5, z: -1 });
    assert.ok(Math.abs(b.x - a.x - 0.25) < 1e-12);
    assert.ok(Math.abs(b.y - a.y - 0.1) < 1e-12);
    assert.ok(Math.abs(b.z - a.z + 1) < 1e-12);
    // With no heading the root sits the rest offset below the socket.
    const rest: IAutoMovieVector3 = offset(body);
    const level: IAutoMovieVector3 = prepareSeatedRoot(body, { yaw: 0, pitch: 0, roll: 0 })({
      x: 0,
      y: 0,
      z: 0,
    });
    assert.ok(Math.abs(level.y + rest.y) < 1e-12);
  });
});
