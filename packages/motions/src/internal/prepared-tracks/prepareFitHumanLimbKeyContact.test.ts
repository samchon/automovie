import { nclose } from "@automovie/config";
import { AutoMovieCoreBoneIndex, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieSeededChainFit,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareFitHumanLimb } from "../arm-pose-planning/prepareFitHumanLimb";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareFitHumanLimbKeyContact } from "./prepareFitHumanLimbKeyContact";

test("a fixed socket shares setup across poses but admits every new placement", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const pose: IAutoMoviePose = prepareResolveHumanPosture(body)({
    root: { x: 0, y: body.measure.hipHeight, z: 0 },
    yaw: 0, pitch: 0, roll: 0, joints: {}, limbs: {},
  }).pose;
  const rest: IAutoMovieResolvedBones = body.poseResolution.resolveMap(pose);
  const hand: number = AutoMovieCoreBoneIndex.leftHand;
  const elbow: number = AutoMovieCoreBoneIndex.leftLowerArm;
  const wrist: IAutoMovieVector3 = rest[hand]!.worldPosition;
  const mid: IAutoMovieVector3 = rest[elbow]!.worldPosition;
  const fitted: IAutoMovieSeededChainFit = requireMotionValue(
    prepareFitHumanLimb(body, "leftArm")(pose, {
      point: { x: wrist.x, y: wrist.y + 0.15, z: wrist.z + 0.2 },
      bend: { x: mid.x + 0.1, y: mid.y, z: mid.z - 0.1 },
    }, []),
  );
  const original: IAutoMovieResolvedBones = body.poseResolution.resolveMap(fitted.pose);
  const base: IAutoMovieResolvedBone = original[hand]!;
  const root: IAutoMoviePose["root"] = fitted.pose.root;
  assert.ok(root !== null);
  let preparations: number = 0;
  let descents: number = 0;
  let captures: number = 0;
  const demands: (readonly AutoMovieHumanoidBone[])[] = [];
  const counted: IAutoMovieMotionHumanBody = {
    ...body,
    get skeleton(): IAutoMovieMotionHumanBody["skeleton"] {
      ++preparations;
      return body.skeleton;
    },
    poseResolution: {
      ...body.poseResolution,
      preparePose(
        source: IAutoMoviePose,
        requested?: readonly AutoMovieHumanoidBone[],
      ): IAutoMovieSkeletonPoseResolution.IOverlayReader {
        ++descents;
        return body.poseResolution.preparePose(source, requested);
      },
      prepareBones(names: readonly AutoMovieHumanoidBone[]): IAutoMovieSkeletonPoseResolution.IBoneDemand {
        if (names.includes("leftLowerArm") && names.includes("hips"))
          demands.push(names);
        return body.poseResolution.prepareBones(names);
      },
    },
  };
  const close: ReturnType<typeof prepareFitHumanLimbKeyContact> =
    prepareFitHumanLimbKeyContact(counted, "left");
  const contact: IAutoMovieVector3 = { x: 0, y: 0.04, z: 0.02 };
  const placed: AutoMovieHumanSide[] = [];
  const goal: IAutoMovieHumanLimbGoal = {
    point: base.worldPosition,
    rotation: base.worldRotation,
    bend: original[elbow]!.worldPosition,
    contact,
  };
  const initial: number = preparations;
  assert.equal(close(fitted, { ...goal, rotation: undefined }, placed), fitted);
  assert.equal(preparations, initial);
  assert.equal(descents, 0);

  function exact(actual: number, expected: number): void {
    assert.ok(nclose(actual, expected, 0));
    if (expected === 0) assert.ok(Object.is(actual, expected));
  }

  // A translation of the entire posed rig and its requested hand translates
  // the displayed hand by the same vector. No previous solution can serve it.
  function check(dx: number, tolerance?: number): void {
    const point: IAutoMovieVector3 = { ...base.worldPosition, x: base.worldPosition.x + dx };
    const moved: IAutoMovieSeededChainFit = {
      ...fitted,
      pose: {
        ...fitted.pose,
        root: { ...root!, translation: { ...root!.translation, x: root!.translation.x + dx } },
      },
    };
    const frames: IAutoMovieRigidTransform[] = [];
    const result: IAutoMovieSeededChainFit = close(moved, {
      ...goal, point, bend: { ...goal.bend, x: goal.bend.x + dx },
    }, placed, tolerance, undefined, (frame: IAutoMovieRigidTransform): void => {
      frames.push(frame);
    });
    const shown: IAutoMovieResolvedBones = body.poseResolution.resolveMap(result.pose);
    assert.ok(nclose(AutoMovieCoreVector3.distance(shown[hand]!.worldPosition, point), 0, 1e-9));
    assert.equal(frames.length, result === moved ? 0 : 1);
    for (const frame of frames) {
      ++captures;
      for (const axis of ["x", "y", "z"] as const)
        exact(frame.position[axis], shown[hand]!.worldPosition[axis]);
      for (const axis of ["x", "y", "z", "w"] as const)
        exact(frame.rotation[axis], shown[hand]!.worldRotation[axis]);
    }
  }
  check(0);
  placed.push("right");
  check(0.25);
  placed.length = 0;
  check(-0.125);
  assert.equal(preparations - initial, 1);
  assert.equal(descents, 3);
  assert.equal(demands.length, 2);
  assert.ok(!demands[0]!.includes("rightHand"));
  assert.ok(demands[1]!.includes("rightHand"));
  contact.x = -0;
  check(0);
  assert.equal(preparations - initial, 2);
  contact.y = 0.025;
  check(0);
  assert.equal(preparations - initial, 3);
  check(0, 1e-5);
  check(0.25, 1e-5);
  assert.equal(preparations - initial, 4);
  assert.equal(descents, 7);
  assert.ok(captures > 0);
  assert.equal(demands.length, 2);
});
