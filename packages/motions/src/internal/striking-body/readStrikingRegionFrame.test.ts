import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { readStrikingRegionFrame } from "./readStrikingRegionFrame";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

test("reads the stored region frame when no tangent offset is asked", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const stored = body.surfaces.regions.abdomen;
  assert.equal(readStrikingRegionFrame(body, "abdomen"), stored);
  assert.equal(readStrikingRegionFrame(body, "abdomen", { up: 0, out: 0 }), stored);
});

test("moves the frame over the surface for a tangent offset", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const stored = body.surfaces.regions.abdomen;
  const raised = readStrikingRegionFrame(body, "abdomen", { up: 0.05, out: 0 });
  assert.equal(raised.bone, stored.bone);
  assert.ok(AutoMovieEngineVector3.distance(raised.point, stored.point) > 0.01);
});
