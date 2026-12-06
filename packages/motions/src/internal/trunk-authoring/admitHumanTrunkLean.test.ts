import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { captureRefusal } from "../../../../../test/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IAuthoredHumanTrunkLean } from "./IAuthoredHumanTrunkLean";
import { admitHumanTrunkLean } from "./admitHumanTrunkLean";

const opening: IAutoMovieMotionHumanPosture = {
  root: { x: 0, y: 0, z: 0 },
  yaw: 0,
  pitch: 0,
  roll: 0,
  joints: { leftFoot: [5, 0, 0], rightFoot: [2, 0, 0] },
  limbs: {},
};
const lean = (angle: number, peak: number = 1): IAuthoredHumanTrunkLean => ({
  toward: { type: "heading", azimuth: 0 },
  angle,
  share: "ankles",
  shift: 0,
  weights: { lumbar: 0, thoracic: 0, cervical: 0 },
  influence: { start: 0, end: 1, rise: 0.25, fall: 0.25, peak },
  ankle: { left: { minimum: -30, maximum: 20 }, right: { minimum: -40, maximum: 20 } },
});

describe("admitHumanTrunkLean", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const refusal = (props: IAuthoredHumanTrunkLean, azimuth: number): AutoMovieMotionHumanRefusal | null =>
    captureRefusal(AutoMovieMotionHumanRefusal, () => admitHumanTrunkLean(body, opening, props, azimuth));

  test("admits a forward ankle tip up to the dorsiflexion the more flexed ankle has left", (): void => {
    // The left ankle stands at 5 of its 20: 15 degrees left.
    assert.equal(refusal(lean(15), 0), null);
    const refused = refusal(lean(16), 0);
    assert.equal(refused?.axis, "angle");
    assert.equal(refused?.value, 16);
    assert.deepEqual(refused?.feasible, { kind: "range", minimum: 0, maximum: 15, unit: "degrees", open: "minimum" });
  });

  test("reads a backward tip against the plantar flexion left, and an oblique one by its part along the facing", (): void => {
    // Backward: the left ankle has 5 - (-30) = 35 left, the right 42.
    assert.equal(refusal(lean(35), 180), null);
    assert.notEqual(refusal(lean(36), 180), null);
    // At 60 degrees off the facing only half the lean tips the ankles: 15 / 0.5.
    assert.equal(refusal(lean(30), 60), null);
    assert.notEqual(refusal(lean(31), 60), null);
  });

  test("weighs the lean at its influence's peak and states the feasible angle before that weight", (): void => {
    assert.equal(refusal(lean(30, 0.5), 0), null);
    const refused = refusal(lean(31, 0.5), 0);
    assert.ok(
      refused?.feasible?.kind === "range" &&
        refused.feasible.maximum !== null &&
        Math.abs(refused.feasible.maximum - 30) < 1e-12,
    );
  });
});
