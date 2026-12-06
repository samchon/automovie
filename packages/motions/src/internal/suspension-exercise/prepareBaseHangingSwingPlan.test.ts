import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareBaseHangingSwingPlan } from "./prepareBaseHangingSwingPlan";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

function refused(run: () => unknown, axis: string): boolean {
  try {
    run();
  } catch (error) {
    return error instanceof AutoMovieMotionHumanRefusal && error.axis === axis;
  }
  return false;
}

test("refuses an entry that is not hanging", async () => {
  const context = motionActionContext(await humanFixtureBody("m-average"), {});
  assert.ok(
    refused(
      () => prepareBaseHangingSwingPlan(context, { holds: [], amplitude: 30 }, 1),
      "base",
    ),
  );
});

test("refuses a giant and an amplitude outside a half turn", async () => {
  const standing = motionActionContext(await humanFixtureBody("m-average"), {});
  const context = { ...standing, entry: { ...standing.entry, base: { kind: "hanging" as const } } };
  assert.ok(refused(() => prepareBaseHangingSwingPlan(context, { holds: [], amplitude: "giant" }, 1), "amplitude"));
  for (const amplitude of [-1, 181])
    assert.ok(refused(() => prepareBaseHangingSwingPlan(context, { holds: [], amplitude }, 1), "amplitude"), `${amplitude}`);
});

test("refuses holds that define no hinge", async () => {
  const standing = motionActionContext(await humanFixtureBody("m-average"), {});
  const context = { ...standing, entry: { ...standing.entry, base: { kind: "hanging" as const }, supports: [] } };
  // No grip, and three grips, define no one- or two-handed hinge.
  assert.ok(refused(() => prepareBaseHangingSwingPlan(context, { holds: [], amplitude: 30 }, 1), "holds"));
  const hold = { effector: { type: "hand" as const, side: "left" as const }, target: { type: "site" as const, entity: "bar", site: "bar" } };
  assert.ok(refused(() => prepareBaseHangingSwingPlan(context, { holds: [hold, hold, hold], amplitude: 30 }, 1), "holds"));
});
