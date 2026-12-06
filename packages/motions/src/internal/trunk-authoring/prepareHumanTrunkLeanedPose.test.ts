import { motionHumanBody } from "../../../../../test/src/support/human/motionHumanBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import type { IAuthoredHumanTrunkLean } from "./IAuthoredHumanTrunkLean";
import { prepareHumanTrunkLeanedPose } from "./prepareHumanTrunkLeanedPose";

const context = motionActionContext(motionHumanBody("m-average"), {});
const pivot = { x: 0, y: 0, z: 0 };
const posture = context.entry.posture;

function leanProps(share: "ankles" | "hips", shift: number): IAuthoredHumanTrunkLean {
  return {
    toward: { type: "heading", azimuth: 0 },
    angle: 10,
    share,
    shift,
    weights: { lumbar: 0.28, thoracic: 0.08, cervical: 0 },
    influence: { start: 0, end: 1, rise: 0.25, fall: 0.25, peak: 1 },
    ankle: {
      left: { minimum: -20, maximum: 28 },
      right: { minimum: -20, maximum: 28 },
    },
  };
}

describe("prepareHumanTrunkLeanedPose", () => {
  test("returns the identical posture reference when weight is zero", () => {
    const lean = prepareHumanTrunkLeanedPose(context, leanProps("hips", 0.05), pivot);
    assert.equal(lean(posture, 0.3, 0), posture);
  });

  test("tips about the ankle pivot along the azimuth by weighted pitch and opposite roll", () => {
    const lean = prepareHumanTrunkLeanedPose(context, leanProps("ankles", 0), pivot);
    const raised = { ...posture, root: { x: 0, y: 0.9, z: 0 } };
    const azimuth: number = Math.PI / 6;
    const tipped = lean(raised, azimuth, 0.5);
    assert.ok(nclose(tipped.pitch - raised.pitch, 5 * Math.cos(azimuth), 1e-9));
    assert.ok(nclose(tipped.roll - raised.roll, -5 * Math.sin(azimuth), 1e-9));
    // Tipping forward (+Z) and left-roll (-Z roll = +X shift) about floor origin advances root.
    assert.ok(tipped.root.z > raised.root.z);
    assert.ok(tipped.root.x > raised.root.x);
  });
});
