import { AutoMovieCoreKinematics } from "@automovie/core";
import { AutoMovieGeometryBoneIndex } from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom } from "@automovie/human";
import type {
  IAutoMovieBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanFixture } from "../../../internal/test/human/fixtures/humanFixture";
import { humanFixtureBody } from "../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../internal/test/motions/motionActionContext";
import { requireMotionValue } from "../../../internal/test/motions/requireMotionValue";
import { AutoMovieMotionHumanPose } from "../authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanBody } from "./AutoMovieMotionHumanBody";

test("create and createResult prepare a body from a canonical rig and carry supplied identity", async (): Promise<void> => {
  const rig = humanFixture.rig("m-average");
  const created: IAutoMovieMotionHumanBody = AutoMovieMotionHumanBody.create(
    rig.skeleton,
    rig.profile,
    rig.anthropometry,
    "female",
  );
  const result: IAutoMovieMotionHumanBody = requireMotionValue(
    AutoMovieMotionHumanBody.createResult(rig.skeleton, rig.profile, rig.anthropometry, "female"),
  );
  assert.equal(created.sex, "female");
  assert.equal(result.sex, "female");
  assert.equal(created.skeleton.bones.length, rig.skeleton.bones.length);
  assert.equal(Object.keys(created.measure).length, Object.keys(result.measure).length);
  for (const key of Object.keys(created.measure) as (keyof typeof created.measure)[])
    assert.ok(Math.abs(created.measure[key] - result.measure[key]) < 1e-12, key);
  assert.ok(created.colliders.segments.length > 0);
  assert.ok(Object.values(created.rest).some((point) => point !== undefined));
  const again: IAutoMovieMotionHumanBody = AutoMovieMotionHumanBody.create(
    rig.skeleton,
    rig.profile,
    rig.anthropometry,
    "female",
  );
  assert.notEqual(created, again);
  for (const bone of ["hips", "head", "leftHand"] as const)
    assert.ok(
      Math.abs(again.rest[AutoMovieGeometryBoneIndex[bone]]!.y - created.rest[AutoMovieGeometryBoneIndex[bone]]!.y) < 1e-12,
      bone,
    );
});

test("createResult refuses unreachable shoulder abduction and create throws its reason", (): void => {
  const rig = humanFixture.rig("m-average");
  const skeleton: IAutoMovieSkeleton = {
    ...rig.skeleton,
    bones: rig.skeleton.bones.map(
      (bone): IAutoMovieBone =>
        bone.bone === "leftUpperArm"
          ? {
              ...bone,
              constraint: {
                ...(bone.constraint ?? AutoMovieHumanDefaultHumanoidRom.leftUpperArm!),
                abduction: null,
                swingDeg: null,
                swingTwist: null,
              },
            }
          : bone,
    ),
  };
  const refused: ReturnType<typeof AutoMovieMotionHumanBody.createResult> =
    AutoMovieMotionHumanBody.createResult(skeleton, rig.profile, rig.anthropometry);
  assert.equal(refused.success, false);
  assert.equal(refused.value, null);
  assert.equal(refused.errors[0]?.kind, "base");
  assert.equal(refused.errors[0]?.axis, "leftUpperArm.abduction");
  assert.throws(
    () => AutoMovieMotionHumanBody.create(skeleton, rig.profile, rig.anthropometry),
    (error: unknown): boolean =>
      error instanceof RangeError && error.message === refused.errors[0]?.reason,
  );
});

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
      bones[AutoMovieGeometryBoneIndex[`${side}${bone}`]]!.worldPosition;
    const [shoulder, elbow, wrist] = [at("UpperArm"), at("LowerArm"), at("Hand")];
    const a = { x: elbow.x - shoulder.x, y: elbow.y - shoulder.y, z: elbow.z - shoulder.z };
    const b = { x: wrist.x - elbow.x, y: wrist.y - elbow.y, z: wrist.z - elbow.z };
    const cos = (a.x * b.x + a.y * b.y + a.z * b.z) / Math.hypot(a.x, a.y, a.z) / Math.hypot(b.x, b.y, b.z);
    return (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
  };
  const constraint = AutoMovieCoreKinematics.getConstraint(
    "leftLowerArm",
    limited.bones[AutoMovieGeometryBoneIndex.leftLowerArm]!.constraint ?? null,
  )!;
  assert.ok(constraint.flexion!.max <= 30);
  assert.ok(flexion(limited, "left") < flexion(body, "left") - 30, "the narrowed elbow stops short");
  assert.ok(Math.abs(flexion(limited, "right") - flexion(body, "right")) < 1e-6, "the other elbow is free");
  assert.equal(AutoMovieMotionHumanBody.narrow(body, {}), body);
  assert.equal(AutoMovieMotionHumanBody.narrow(limited, {}), body);
});
