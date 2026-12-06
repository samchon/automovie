import type { IAutoMovieMotionHumanBody, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { offset } from "./offset";
import { prepareRoot } from "./prepareRoot";

describe("prepareRoot", () => {
  test("subtracts the rest socket offset from the target with no heading", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const rest: IAutoMovieVector3 = offset(body);
    const root: IAutoMovieVector3 = prepareRoot(body)(
      { x: 0.5, y: 0.45, z: -1 },
      { yaw: 0, pitch: 0, roll: 0 },
    );
    assert.ok(Math.abs(root.x - (0.5 - rest.x)) < 1e-12);
    assert.ok(Math.abs(root.y - (0.45 - rest.y)) < 1e-12);
    assert.ok(Math.abs(root.z - (-1 - rest.z)) < 1e-12);
  });

  test("keeps the root at the socket offset's length from the target under a heading", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const rest: IAutoMovieVector3 = offset(body);
    const at: IAutoMovieVector3 = { x: 0, y: 0.45, z: 0 };
    const root: IAutoMovieVector3 = prepareRoot(body)(at, {
      yaw: 47,
      pitch: -15,
      roll: 6,
    });
    assert.ok(
      Math.abs(
        Math.hypot(at.x - root.x, at.y - root.y, at.z - root.z) -
          Math.hypot(rest.x, rest.y, rest.z),
      ) < 1e-12,
    );
  });
});
