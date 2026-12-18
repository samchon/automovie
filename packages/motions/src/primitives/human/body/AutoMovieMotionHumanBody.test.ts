import { AutoMovieCoreBoneIndex, AutoMovieCoreKinematics } from "@automovie/core";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture, IAutoMoviePose } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanFixtureBody } from "../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../internal/test/motions/motionActionContext";
import { AutoMovieMotionHumanPose } from "../authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanBody } from "./AutoMovieMotionHumanBody";

test("a narrowed body holds a joint inside its narrowed range and leaves the rest free", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const limited: IAutoMovieMotionHumanBody = AutoMovieMotionHumanBody.narrow(body, {
    leftLowerArm: {
      flexion: { minimum: 0, maximum: 30 },
      abduction: { minimum: -180, maximum: 180 },
      twist: { minimum: -180, maximum: 180 },
    },
  });
  const bend = (of: IAutoMovieMotionHumanBody): IAutoMoviePose => {
    const context = motionActionContext(of, {});
    const posture: IAutoMovieMotionHumanPosture = {
      ...context.entry.posture,
      joints: { leftLowerArm: [90, 0, 0], rightLowerArm: [90, 0, 0] },
      limbs: {},
    };
    return AutoMovieMotionHumanPose.prepareResolve(context)(posture);
  };
  // The included elbow angle read back from the shown bones.
  const flexion = (of: IAutoMovieMotionHumanBody, side: "left" | "right"): number => {
    const bones = of.poseResolution.resolveMap(bend(of));
    const at = (bone: "UpperArm" | "LowerArm" | "Hand") =>
      bones[AutoMovieCoreBoneIndex[`${side}${bone}`]]!.worldPosition;
    const [shoulder, elbow, wrist] = [at("UpperArm"), at("LowerArm"), at("Hand")];
    const a = { x: elbow.x - shoulder.x, y: elbow.y - shoulder.y, z: elbow.z - shoulder.z };
    const b = { x: wrist.x - elbow.x, y: wrist.y - elbow.y, z: wrist.z - elbow.z };
    const cos = (a.x * b.x + a.y * b.y + a.z * b.z) / Math.hypot(a.x, a.y, a.z) / Math.hypot(b.x, b.y, b.z);
    return (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
  };
  const constraint = AutoMovieCoreKinematics.getConstraint(
    "leftLowerArm",
    limited.bones[AutoMovieCoreBoneIndex.leftLowerArm]!.constraint ?? null,
  )!;
  assert.ok(constraint.flexion!.max <= 30);
  assert.ok(flexion(limited, "left") < flexion(body, "left") - 30, "the narrowed elbow stops short");
  assert.ok(Math.abs(flexion(limited, "right") - flexion(body, "right")) < 1e-6, "the other elbow is free");
  assert.equal(AutoMovieMotionHumanBody.narrow(body, {}), body);
  assert.equal(AutoMovieMotionHumanBody.narrow(limited, {}), body);
});
