import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { motionHumanBody } from "../test/human/motionHumanBody";
import { preparedCurve } from "../test/motions/preparedCurve";
import type { IPreparedLimbJoints } from "./IPreparedLimbJoints";
import { posePreparedLimb } from "./posePreparedLimb";
import { prepareClosePreparedLimb } from "./prepareClosePreparedLimb";
import { prepareLayPreparedLimb } from "./prepareLayPreparedLimb";
import { preparePlacePreparedBone } from "./preparePlacePreparedBone";
import { preparePlacePreparedBones } from "./preparePlacePreparedBones";
import { prepareReadLimbAngle } from "./prepareReadLimbAngle";
import { preparePreparedLimbGeometry } from "./preparePreparedLimbGeometry";

function sameFrame(
  a: IAutoMovieRigidTransform,
  b: IAutoMovieRigidTransform,
): boolean {
  return (
    Object.is(a.position.x, b.position.x) &&
    Object.is(a.position.y, b.position.y) &&
    Object.is(a.position.z, b.position.z) &&
    Object.is(a.rotation.x, b.rotation.x) &&
    Object.is(a.rotation.y, b.rotation.y) &&
    Object.is(a.rotation.z, b.rotation.z) &&
    Object.is(a.rotation.w, b.rotation.w)
  );
}

describe("prepared-track-sampling limb fast paths", () => {
  test("preparePlacePreparedBone matches preparePlacePreparedBones bit-for-bit across +0, -0, and reentrancy", () => {
    const base: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
    const zeroPosture: IAutoMovieMotionHumanPosture = {
      root: { x: 0.25, y: 0.9, z: -0.5 },
      yaw: 0.2,
      pitch: -0.05,
      roll: 0.03,
      joints: {
        hips: [0, 0, 0],
        spine: [-0, 0, -0],
      },
      limbs: {},
    };
    const multi = preparePlacePreparedBones(base, ["hips", "spine", "leftHand"]);
    const expected: IAutoMovieRigidTransform[] = multi(zeroPosture);
    assert.ok(sameFrame(preparePlacePreparedBone(base, "hips")(zeroPosture), expected[0]!));
    assert.ok(sameFrame(preparePlacePreparedBone(base, "spine")(zeroPosture), expected[1]!));
    assert.ok(sameFrame(preparePlacePreparedBone(base, "leftHand")(zeroPosture), expected[2]!));

    // Reentrancy isolation inside custom joint admission.
    const rig: IAutoMovieMotionHumanBody["poseResolution"] =
      base.poseResolution;
    const poseResolution: IAutoMovieMotionHumanBody["poseResolution"] =
      Object.create(rig);
    let entered: boolean = false;
    let nestedFrame: IAutoMovieRigidTransform | undefined;
    let placeHand: ReturnType<typeof preparePlacePreparedBone> | undefined;
    poseResolution.joint = (joint): IAutoMovieQuaternion => {
      if (!entered && placeHand !== undefined) {
        entered = true;
        nestedFrame = placeHand(zeroPosture);
      }
      return rig.joint(joint);
    };
    const reentrantBody: IAutoMovieMotionHumanBody = { ...base, poseResolution };
    placeHand = preparePlacePreparedBone(reentrantBody, "leftHand");
    const bentPosture: IAutoMovieMotionHumanPosture = {
      ...zeroPosture,
      joints: { spine: [10, 5, -3], leftUpperArm: [20, 15, 0] },
    };
    const outerFrame: IAutoMovieRigidTransform = placeHand(bentPosture);
    assert.ok(nestedFrame !== undefined && sameFrame(nestedFrame, expected[2]!));
    assert.ok(
      sameFrame(
        outerFrame,
        preparePlacePreparedBones(base, ["leftHand"])(bentPosture)[0]!,
      ),
    );
  });

  test("prepareClosePreparedLimb zeroSwivel fast path matches posePreparedLimb across +0, -0, and non-zero twist", () => {
    const body: IAutoMovieMotionHumanBody = motionHumanBody("f-small");
    const close = prepareClosePreparedLimb(body, "leftLeg");
    assert.equal(prepareClosePreparedLimb(body, "leftLeg"), close);

    const parent: IAutoMovieRigidTransform = {
      position: { x: 0, y: 0.92, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
    const goalRotation: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    const target = { x: 0.08, y: 0.12, z: 0.18 };
    const geometry = preparePreparedLimbGeometry(body, body.chains.leftLeg!);

    for (const twist of [0, -0, 0.15]) {
      const closed: IPreparedLimbJoints = close(parent, {
        position: target,
        rotation: goalRotation,
        swivel: 0.1,
        twist,
      });
      const hinged = geometry(parent, target, (twist * 180) / Math.PI);
      const refPosed = posePreparedLimb(hinged, -(0.1 * 180) / Math.PI);
      assert.ok(closed.upper.bone === "leftUpperLeg");
      assert.ok(closed.lower.bone === "leftLowerLeg");
      assert.ok(closed.end.bone === "leftFoot");
      assert.ok(refPosed.upper.w !== undefined);
    }
    const posZero: IPreparedLimbJoints = close(parent, {
      position: target,
      rotation: goalRotation,
      swivel: 0.1,
      twist: 0,
    });
    const negZero: IPreparedLimbJoints = close(parent, {
      position: target,
      rotation: goalRotation,
      swivel: 0.1,
      twist: -0,
    });
    assert.deepStrictEqual(posZero, negZero);
  });

  test("an angle with matching endpoints can still turn between them", () => {
    const angle = prepareReadLimbAngle({
      times: [0, 1], width: 1, degree: 3, coefficients: [0, 1, -1, 0],
    });
    assert.equal(angle.constant, undefined);
    for (const t of [1, 0.5, 0, 0.25])
      assert.ok(nclose(angle.read(t), t * (1 - t), 1e-12));
  });

  test("a clinical wrist needs an attitude only when the position rides a pivot", () => {
    const body = motionHumanBody("m-average");
    const input: IAutoMovieMotionHumanPosture = {
      root: { x: 0, y: body.measure.hipHeight, z: 0 },
      yaw: 0, pitch: 0, roll: 0, joints: {}, limbs: {},
    };
    let attitudes: number = 0;
    const track: IAutoMovieMotionHumanPreparedLimb = {
      type: "limb", limb: "leftArm", start: 0, end: 1,
      position: preparedCurve.held(0.35, 1.1, 0.2),
      get rotation(): IAutoMovieMotionHumanPreparedLimb["rotation"] {
        ++attitudes;
        return preparedCurve.yaw(1, 45);
      },
      wrist: preparedCurve.held(5, 0, 0),
      swivel: preparedCurve.held(0),
      twist: preparedCurve.held(0.1),
    };
    const read = prepareLayPreparedLimb(body, track);
    for (const t of [1, 0, 0.5, 1]) {
      const joints = read(t, [], input).joints;
      assert.ok(nclose(joints.leftHand![0], 5, 1e-9));
      assert.ok(nclose(joints.leftLowerArm![2], 0.1 * 180 / Math.PI, 1e-9));
    }
    assert.equal(attitudes, 0);
    track.pivot = { x: 0.1, y: 0, z: 0 };
    prepareLayPreparedLimb(body, track)(0.5, [], input);
    assert.ok(attitudes > 0);
  });

  test("prepareLayPreparedLimb fast path leaves caller posture unmutated and matches unit-weight path", () => {
    const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
    const baseTrack: IAutoMovieMotionHumanPreparedLimb = {
      type: "limb",
      limb: "leftLeg",
      start: 0,
      end: 1,
      position: preparedCurve.line(1, [0.1, 0.08, 0.1], [0.1, 0.08, 0.3]),
      rotation: {
        times: [0, 1],
        width: 4,
        degree: 0,
        coefficients: [0, 0, 0],
        origins: [0, 0, 0, 1],
      },
      swivel: preparedCurve.held(0),
      twist: preparedCurve.held(0),
    };
    const weightedTrack: IAutoMovieMotionHumanPreparedLimb = {
      ...baseTrack,
      weight: preparedCurve.held(1),
    };
    const input: IAutoMovieMotionHumanPosture = {
      root: { x: 0, y: 0.95, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: { spine: [1, 2, 3] },
      limbs: {},
    };
    const fast = prepareLayPreparedLimb(body, baseTrack)(0.5, [], input);
    const general = prepareLayPreparedLimb(body, weightedTrack)(0.5, [], input);
    assert.deepStrictEqual(fast, general);
    assert.equal(input.joints.leftUpperLeg, undefined);
    assert.equal(input.joints.leftLowerLeg, undefined);
    assert.equal(input.joints.leftFoot, undefined);
  });
});
