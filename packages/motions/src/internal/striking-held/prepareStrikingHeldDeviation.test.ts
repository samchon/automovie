import type { IAutoMovieMotionHumanStrikingHeld } from "@automovie/interface";

import { prepareStrikingHeldDeviation } from "./prepareStrikingHeldDeviation";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

/** A 0.8 m tool along +Z whose tip lies 0.3 m ahead of the wrist. */
const TOOL: IAutoMovieMotionHumanStrikingHeld.ITool = {
  side: "right",
  tip: { x: 0, y: 0, z: 0.3 },
  axis: { x: 0, y: 0, z: 1 },
  edge: { x: 0, y: 1, z: 0 },
  rolls: false,
  length: 0.8,
  span: null,
};
const LEVEL: IAutoMovieMotionHumanStrikingHeld.IHandFrame = { point: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
/** A quarter turn about +X. */
const TURNED: IAutoMovieMotionHumanStrikingHeld.IHandFrame = {
  point: { x: 0, y: 0, z: 0 },
  rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
};

test("reads no deviation between equal frames and a shift's length between shifted ones", () => {
  const deviation = prepareStrikingHeldDeviation(TOOL, 0);
  assert.equal(deviation(LEVEL, LEVEL), 0);
  const shifted = { ...LEVEL, point: { x: 0.03, y: 0, z: 0.04 } };
  assert.ok(Math.abs(deviation(LEVEL, shifted) - 0.05) < 1e-15);
});

test("takes the larger of the working and the behind point's displacement under a turn", () => {
  // A quarter turn moves a point r from the wrist along the axis by r sqrt 2.
  // Without a back length the behind point sits a tool length behind the tip:
  // 0.3 - 0.8 = -0.5 m, which moves farther than the 0.3 m tip.
  assert.ok(Math.abs(prepareStrikingHeldDeviation(TOOL, 0)(LEVEL, TURNED) - 0.5 * Math.SQRT2) < 1e-12);
  // A 0.1 m back length puts it at 0.2 m, so the tip moves farther.
  assert.ok(Math.abs(prepareStrikingHeldDeviation(TOOL, 0.1)(LEVEL, TURNED) - 0.3 * Math.SQRT2) < 1e-12);
});
