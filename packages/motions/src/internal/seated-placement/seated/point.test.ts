import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanSeated, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { DEPTH_CLEAR } from "./DEPTH_CLEAR";
import { point } from "./point";

describe("point", () => {
  const at: IAutoMovieVector3 = { x: 1, y: 0.45, z: 2 };
  function close(actual: IAutoMovieVector3, expected: IAutoMovieVector3, label: string): void {
    for (const axis of ["x", "y", "z"] as const)
      assert.ok(Math.abs(actual[axis] - expected[axis]) <= 1e-12, `${label} ${axis}: ${actual[axis]} vs ${expected[axis]}`);
  }

  test("rests the socket behind the front edge, at the seat's edge line, never below the surface", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const placed: IAutoMovieVector3 = point(body, { at, yaw: 0 });
    // Yaw 0 faces +Z, so behind the front edge is -Z.
    assert.ok(placed.z < at.z);
    assert.ok(Math.abs(placed.x - at.x) <= 1e-12);
    assert.ok(placed.y >= at.y);
  });

  test("moves the socket forward to 2 cm inside a shallow seat's depth", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const deep: IAutoMovieVector3 = point(body, { at, yaw: 0 });
    const depth: number = 0.1;
    const shallow: IAutoMovieVector3 = point(body, { at, yaw: 0, depth });
    close(shallow, { x: deep.x, y: deep.y, z: at.z - (depth - DEPTH_CLEAR) }, "shallow");
    // A seat deeper than the socket's own place leaves it where it was.
    close(point(body, { at, yaw: 0, depth: 5 }), deep, "deep");
  });

  test("turns the place with the seat's heading about the front edge", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const straight: IAutoMovieVector3 = point(body, { at, yaw: 0 });
    const back: number = at.z - straight.z;
    // Yaw 90 maps the seat's -Z onto world -X.
    close(point(body, { at, yaw: 90 }), { x: at.x - back, y: straight.y, z: at.z }, "yaw 90");
  });

  test("places a level seat stated with a zero tilt where the plain seat is", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const seat: IAutoMovieMotionHumanSeated.ISeat = { at, yaw: 30 };
    close(point(body, { ...seat, pitch: 0, roll: 0 }), point(body, seat), "level");
  });

  test("lays the place along a pitched seat's surface at the same distance from its edge", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const level: IAutoMovieVector3 = point(body, { at, yaw: 0 });
    const pitched: IAutoMovieVector3 = point(body, { at, yaw: 0, pitch: 10 });
    const distance = (p: IAutoMovieVector3): number => Math.hypot(p.x - at.x, p.y - at.y, p.z - at.z);
    assert.ok(Math.abs(distance(pitched) - distance(level)) <= 1e-12);
    assert.ok(Math.abs(pitched.y - level.y) > 1e-6);
  });
});
