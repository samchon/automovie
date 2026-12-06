import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanStrikingHeld } from "@automovie/interface";

import { createBareStrikingTool } from "./createBareStrikingTool";

import { prepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

test("strikes with the grip socket itself along the hand's medial axis", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const right: IAutoMovieMotionHumanStrikingHeld.ITool = createBareStrikingTool(body, "right");
  const left: IAutoMovieMotionHumanStrikingHeld.ITool = createBareStrikingTool(body, "left");
  assert.deepEqual([right.tip, right.axis, right.length, right.rolls, right.span], [
    { x: 0, y: 0, z: 0 },
    { x: -1, y: 0, z: 0 },
    0,
    false,
    null,
  ]);
  assert.deepEqual([left.side, left.axis], ["left", { x: 1, y: 0, z: 0 }]);
});

test("leads with a unit edge across the axis, facing back from the grip's forward", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  for (const side of ["left", "right"] as const) {
    const { axis, edge } = createBareStrikingTool(body, side);
    assert.ok(Math.abs(AutoMovieEngineVector3.length(edge) - 1) < 1e-12, side);
    assert.ok(Math.abs(AutoMovieEngineVector3.dot(edge, axis)) < 1e-12, side);
    assert.ok(AutoMovieEngineVector3.dot(edge, prepareOffset(body, side, "grip")().forward) < 0, side);
  }
});
