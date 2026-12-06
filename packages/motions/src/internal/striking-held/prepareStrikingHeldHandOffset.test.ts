import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanStrikingHeld, IAutoMovieVector3 } from "@automovie/interface";

import { prepareStrikingHeldHandOffset } from "./prepareStrikingHeldHandOffset";
import { prepareStrikingHeldPoint } from "./prepareStrikingHeldPoint";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

/** A 0.8 m tool along +Z whose tip lies 0.3 m ahead of the wrist, its edge along +Y. */
const TOOL: IAutoMovieMotionHumanStrikingHeld.ITool = {
  side: "right",
  tip: { x: 0, y: 0, z: 0.3 },
  axis: { x: 0, y: 0, z: 1 },
  edge: { x: 0, y: 1, z: 0 },
  rolls: false,
  length: 0.8,
  span: null,
};

const AT: IAutoMovieVector3 = { x: 0.4, y: 1.1, z: 0.6 };

function near(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return AutoMovieEngineVector3.distance(a, b) < 1e-12;
}

test("turns the tool's axis onto the requested one and its edge onto the requested edge's perpendicular part", () => {
  // An unnormalized +Y axis and an edge leaning into it.
  const { rotation } = prepareStrikingHeldHandOffset(TOOL, 0)({ x: 0, y: 2, z: 0 }, { x: 1, y: 0.5, z: 0 })(AT);
  assert.ok(near(AutoMovieEngineQuaternion.rotateVector(rotation, TOOL.axis), { x: 0, y: 1, z: 0 }));
  assert.ok(near(AutoMovieEngineQuaternion.rotateVector(rotation, TOOL.edge), { x: 1, y: 0, z: 0 }));
});

test("places the wrist so the kept point behind the working point lands on the requested point", () => {
  for (const back of [0, 0.1]) {
    const frame = prepareStrikingHeldHandOffset(TOOL, back)({ x: 0, y: 1, z: 0 }, { x: 1, y: 0, z: 0 })(AT);
    assert.ok(near(prepareStrikingHeldPoint(TOOL, back)(frame), AT), `back ${back}`);
    // The kept point lies 0.3 - back ahead of the wrist along the turned axis.
    assert.ok(near(frame.point, { ...AT, y: AT.y - (0.3 - back) }), `back ${back}`);
  }
});
