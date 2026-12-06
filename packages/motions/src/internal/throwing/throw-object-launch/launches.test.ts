import type { IAutoMovieMotionHumanThrowObjectLaunch } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { launches } from "./launches";

describe("launches", () => {
  test("publishes the release point and velocity, with the attitude when given", () => {
    assert.deepEqual(launches("knife", undefined, LAUNCH), [
      { prop: "knife", time: 0.5, point: LAUNCH.point, velocity: LAUNCH.velocity },
    ]);
    assert.deepEqual(
      launches("knife", { kind: "velocity" }, LAUNCH)[0]!.attitude,
      { kind: "velocity" },
    );
  });

  test("publishes nothing for an empty-handed throw", () => {
    assert.deepEqual(launches(undefined, { kind: "velocity" }, LAUNCH), []);
  });
});

const LAUNCH: IAutoMovieMotionHumanThrowObjectLaunch.ILaunch = {
  time: 0.5,
  point: { x: 0.2, y: 1.6, z: 0.3 },
  velocity: { x: 0, y: 4, z: 9 },
  target: { x: 0.2, y: 0.9, z: 9.3 },
};
