import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanSwordHeld } from "./humanSwordHeld";

describe("humanSwordHeld", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const display = motionActionContext.prepareDisplay(body)(context.entry.posture);

  test("returns the entry pose's world grip point and hand rotation for either side", () => {
    const left = humanSwordHeld(context, "left");
    const right = humanSwordHeld(context, "right");
    // Standing entry is symmetric across the sagittal plane (x=0).
    assert.ok(Math.abs(left.point.x + right.point.x) < 1e-4);
    assert.ok(Math.abs(left.point.y - right.point.y) < 1e-4);
    assert.ok(Math.abs(left.point.z - right.point.z) < 1e-4);
    const rHand = display.bones[AutoMovieEngineBoneIndex.rightHand]!.worldRotation;
    assert.ok(
      Math.hypot(
        right.rotation.x - rHand.x,
        right.rotation.y - rHand.y,
        right.rotation.z - rHand.z,
        right.rotation.w - rHand.w,
      ) < 1e-9,
    );
  });
});
