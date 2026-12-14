import { AutoMovieCoreBoneIndex, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePickUpPostureShoulder } from "../../prop-handling/preparePickUpPostureShoulder";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import type { IStance } from "./IStance";
import { lowered } from "./lowered";

test("a kneeling reach keeps both knees and feet still throughout the lean", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: -body.rest[AutoMovieCoreBoneIndex.leftLowerLeg]!.y, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: { leftLowerLeg: [90, 0, 0], rightLowerLeg: [90, 0, 0] },
    limbs: {},
  };
  const context: IAutoMovieMotionHumanActionContext<object> = motionActionContext(
    body, {}, { posture, base: { kind: "kneeling" } },
  );
  const shoulder: ReturnType<typeof preparePickUpPostureShoulder> =
    preparePickUpPostureShoulder(context, "right");
  const start: IAutoMovieVector3 = shoulder(posture);
  const reach: number = body.measure.upperArm + body.measure.forearm;
  const target: IAutoMovieVector3 = { ...start, y: start.y - reach, z: start.z + 0.3 };
  const stance: IStance = requireMotionValue(lowered(context, "right", target, reach));
  assert.ok(AutoMovieCoreVector3.distance(shoulder(stance.posture), target) <= reach);
  const display: ReturnType<typeof motionActionContext.prepareDisplay> =
    motionActionContext.prepareDisplay(body);
  const entered: IAutoMovieResolvedBones = display(posture).bones;
  for (const share of [0.5, 1]) {
    const leaned: IAutoMovieResolvedBones = display(stance.at(share)).bones;
    for (const bone of ["leftLowerLeg", "rightLowerLeg", "leftFoot", "rightFoot"] as const) {
      const index: number = AutoMovieCoreBoneIndex[bone];
      assert.ok(AutoMovieCoreVector3.distance(
        entered[index]!.worldPosition, leaned[index]!.worldPosition,
      ) < 1e-9);
    }
  }
  assert.equal(lowered(context, "right", { ...target, z: target.z + 3 }, reach).success, false);
});
