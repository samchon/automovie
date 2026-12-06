import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { offset } from "./offset";
import { prepareRoot } from "./prepareRoot";
import { prepareSocket } from "./prepareSocket";

describe("prepareSocket", () => {
  const posture = (
    root: IAutoMovieVector3,
    yaw: number,
    pitch: number,
    roll: number,
  ): IAutoMovieMotionHumanPosture => ({ root, yaw, pitch, roll, joints: {}, limbs: {} });

  test("adds the rest socket offset to the root with no heading", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const rest: IAutoMovieVector3 = offset(body);
    const socket: IAutoMovieVector3 = prepareSocket(body)(
      posture({ x: 1, y: 0, z: -2 }, 0, 0, 0),
    );
    assert.ok(Math.abs(socket.x - (1 + rest.x)) < 1e-12);
    assert.ok(Math.abs(socket.y - rest.y) < 1e-12);
    assert.ok(Math.abs(socket.z - (-2 + rest.z)) < 1e-12);
  });

  test("turns the offset with the heading, keeping its distance from the root", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const rest: IAutoMovieVector3 = offset(body);
    const root: IAutoMovieVector3 = { x: 0.3, y: 0.1, z: 0.4 };
    const socket: IAutoMovieVector3 = prepareSocket(body)(posture(root, 90, 0, 0));
    // A yaw about world Y keeps the height and the horizontal radius.
    assert.ok(Math.abs(socket.y - root.y - rest.y) < 1e-12);
    assert.ok(
      Math.abs(
        Math.hypot(socket.x - root.x, socket.z - root.z) - Math.hypot(rest.x, rest.z),
      ) < 1e-12,
    );
  });

  test("inverts prepareRoot under any heading", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("f-small");
    const at: IAutoMovieVector3 = { x: -0.4, y: 0.46, z: 1.2 };
    const socketOf = prepareSocket(body);
    const rootOf = prepareRoot(body);
    for (const [yaw, pitch, roll] of [
      [0, 0, 0],
      [35, -12, 4],
      [-170, 20, -8],
    ] as const) {
      const root: IAutoMovieVector3 = rootOf(at, { yaw, pitch, roll });
      const socket: IAutoMovieVector3 = socketOf(posture(root, yaw, pitch, roll));
      assert.ok(Math.abs(socket.x - at.x) < 1e-12);
      assert.ok(Math.abs(socket.y - at.y) < 1e-12);
      assert.ok(Math.abs(socket.z - at.z) < 1e-12);
    }
  });
});
