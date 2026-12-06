import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readHumanBodySurfaceFrame } from "./readHumanBodySurfaceFrame";

const region = { bone: "chest" };
const socket = { bone: "rightHand" };
const body = {
  surfaces: { regions: { sternum: region, both: region }, sockets: { palm: socket, both: socket } },
} as unknown as IAutoMovieMotionHumanBody;

describe("readHumanBodySurfaceFrame", () => {
  test("reads a region, then a socket, preferring the region of a shared name", () => {
    assert.equal(readHumanBodySurfaceFrame(body, "sternum"), region);
    assert.equal(readHumanBodySurfaceFrame(body, "palm"), socket);
    assert.equal(readHumanBodySurfaceFrame(body, "both"), region);
  });

  test("throws for a name the body neither marks nor sockets", () => {
    assert.throws(() => readHumanBodySurfaceFrame(body, "tail"), /The body has no region or socket tail/);
  });
});
