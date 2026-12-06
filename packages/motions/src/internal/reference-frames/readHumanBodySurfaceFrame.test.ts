import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { readHumanBodySurfaceFrame } from "./readHumanBodySurfaceFrame";

describe("readHumanBodySurfaceFrame", async () => {
  const base = await humanFixtureBody("m-average");
  const region = Object.values(base.surfaces.regions)[0]!;
  const socket = Object.values(base.surfaces.sockets)[0]!;
  const body: IAutoMovieMotionHumanBody = {
    ...base,
    surfaces: {
      regions: { sternum: region, both: region },
      sockets: { palm: socket, both: socket },
    },
  };

  test("reads a region, then a socket, preferring the region of a shared name", () => {
    assert.equal(readHumanBodySurfaceFrame(body, "sternum"), region);
    assert.equal(readHumanBodySurfaceFrame(body, "palm"), socket);
    assert.equal(readHumanBodySurfaceFrame(body, "both"), region);
  });

  test("throws for a name the body neither marks nor sockets", () => {
    assert.throws(() => readHumanBodySurfaceFrame(body, "tail"), /The body has no region or socket tail/);
  });
});
