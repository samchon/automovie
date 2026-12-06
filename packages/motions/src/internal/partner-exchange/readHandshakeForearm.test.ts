import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { readHandshakeForearm } from "./readHandshakeForearm";

describe("readHandshakeForearm", () => {
  test("is shorter than the forearm plus the socket's distance from the wrist, the socket lying off the forearm's line", async () => {
    for (const name of ["m-average", "f-small"] as const) {
      const body: IAutoMovieMotionHumanBody = await humanFixtureBody(name);
      for (const side of ["left", "right"] as const) {
        const socket: number = AutoMovieEngineVector3.length(prepareOffset(body, side, "palm")().point);
        const forearm: number = readHandshakeForearm(body, side);
        assert.ok(forearm < body.measure.forearm + socket, `${name}:${side}`);
        assert.ok(forearm > body.measure.forearm - socket, `${name}:${side}`);
      }
    }
  });

  test("measures both arms of a symmetric body alike", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    assert.ok(Math.abs(readHandshakeForearm(body, "left") - readHandshakeForearm(body, "right")) < 1e-9);
  });
});
