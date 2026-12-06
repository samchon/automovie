import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieVector3 } from "@automovie/interface";

import { fist } from "./fist";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

test("pulls each fist socket in toward the hand by the forearm radius", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  for (const side of ["left", "right"] as const) {
    const socket: IAutoMovieVector3 = body.surfaces.sockets[side === "left" ? "fistLeft" : "fistRight"].point;
    const point: IAutoMovieVector3 = fist(body, side);
    const length: number = AutoMovieEngineVector3.length(socket);
    // Along the socket's direction, shortened by the radius.
    assert.ok(Math.abs(AutoMovieEngineVector3.length(point) - (length - body.measure.forearmRadius)) < 1e-12, side);
    assert.ok(AutoMovieEngineVector3.length(AutoMovieEngineVector3.cross(point, socket)) < 1e-12, side);
    assert.ok(AutoMovieEngineVector3.dot(point, socket) > 0, side);
  }
});
