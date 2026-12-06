import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { COURT_STROKE_PROFILES } from "./COURT_STROKE_PROFILES";
import { REFERENCE_STATURE } from "./court-stroke/REFERENCE_STATURE";
import { courtStroke } from "./courtStroke";

describe("courtStroke", () => {
  test("scales stroke beat duration by sqrt(stature / REFERENCE_STATURE) and mirrors lead foot by side", async () => {
    const body = await humanFixtureBody("m-average");
    const scale = Math.sqrt(body.measure.stature / REFERENCE_STATURE);
    const beats = COURT_STROKE_PROFILES.tennisForehand.beats;
    const expectedEnd = (beats[0] + beats[1] + beats[2]) * scale;

    const rightCtx = motionActionContext(body, { side: "right" as const });
    const leftCtx = motionActionContext(body, { side: "left" as const });
    const rightPlan = courtStroke(rightCtx, "tennisForehand", {});
    const leftPlan = courtStroke(leftCtx, "tennisForehand", {});

    assert.equal(rightPlan.contact, "stroke");
    assert.ok(nclose(rightPlan.end, expectedEnd, 1e-9));

    const strokeTime = rightPlan.events.find((e) => e.name === "stroke")!.time;
    const rightAtHit = rightPlan.posture(strokeTime);
    const leftAtHit = leftPlan.posture(strokeTime);
    const entryRightFootZ = rightCtx.entry.feet.right.ankle.z;
    const entryLeftFootZ = leftCtx.entry.feet.left.ankle.z;
    assert.ok(rightAtHit.limbs.rightLeg!.point.z > entryRightFootZ + 0.05);
    assert.ok(leftAtHit.limbs.leftLeg!.point.z > entryLeftFootZ + 0.05);
    assert.ok(
      nclose(
        rightAtHit.root.x + leftAtHit.root.x,
        2 * rightCtx.entry.posture.root.x,
        1e-6,
      ),
    );
  });

  test("inserts symmetric takeoff and landing flight events on airborne strokes", async () => {
    const body = await humanFixtureBody("m-average");
    const ctx = motionActionContext(body, { side: "right" as const });
    const serve = courtStroke(ctx, "tennisServe", {
      contact: { x: 0.25, y: 2.35, z: 0.4 },
    });

    const takeoff = serve.events.find((e) => e.name === "takeoff")!.time;
    const stroke = serve.events.find((e) => e.name === "stroke")!.time;
    const landing = serve.events.find((e) => e.name === "landing")!.time;
    assert.ok(takeoff < stroke && stroke < landing);
    assert.ok(nclose(stroke - takeoff, landing - stroke, 1e-9));

    const atStart = serve.posture(0);
    const atApex = serve.posture(stroke);
    assert.equal(atApex.limbs.leftLeg?.planted, false);
    assert.equal(atApex.limbs.rightLeg?.planted, false);
    assert.ok(atApex.root.y > atStart.root.y);
  });
});
