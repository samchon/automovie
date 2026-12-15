import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanWork,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSeededChainFit,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionHumanBody } from "../test/human/motionHumanBody";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareProjectHumanLimb } from "../arm-pose-planning/prepareProjectHumanLimb";
import { prepareKeyProjection } from "./prepare-fit-human-limb-key/prepareKeyProjection";
import { prepareFitHumanLimb } from "../arm-pose-planning/prepareFitHumanLimb";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { prepareReadPreparedScalar } from "../prepared-track-sampling/prepareReadPreparedScalar";
import { prepareReadPreparedLimbFrame } from "../prepared-track-sampling/prepareReadPreparedLimbFrame";
import type { IHumanLimbKey } from "./IHumanLimbKey";
import type { IHumanLimbTrackKeys } from "./IHumanLimbTrackKeys";
import { prepareHumanLimbTrackResult } from "./prepareHumanLimbTrackResult";

/** The average man's left hand at rest, and keys lifting and reaching it. */
interface IScene {
  body: IAutoMovieMotionHumanBody;
  pose: IAutoMoviePose;
  rest: IAutoMovieVector3;
  goal: (lift: number, reach: number) => IHumanLimbKey["goal"];
  keys: (props: Partial<IHumanLimbTrackKeys>) => IHumanLimbTrackKeys;
}

/** Build a world-space limb track from the body's resting wrist and elbow. */
function scene(): IScene {
  const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
  const pose: IAutoMoviePose = prepareResolveHumanPosture(body)({
    root: { x: 0, y: body.measure.hipHeight, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  }).pose;
  const bones: IAutoMovieResolvedBones = preparePoseBones(body, ["leftHand", "leftLowerArm"])(pose);
  const rest: IAutoMovieVector3 = bones[AutoMovieCoreBoneIndex.leftHand]!.worldPosition;
  const rotation: IAutoMovieQuaternion = bones[AutoMovieCoreBoneIndex.leftHand]!.worldRotation;
  const elbow: IAutoMovieVector3 = bones[AutoMovieCoreBoneIndex.leftLowerArm]!.worldPosition;
  function goal(lift: number, reach: number): IHumanLimbKey["goal"] {
    return {
      point: { x: rest.x, y: rest.y + lift, z: rest.z + reach },
      bend: { x: elbow.x + 0.1, y: elbow.y, z: elbow.z - 0.1 },
      rotation,
    };
  }
  function keys(props: Partial<IHumanLimbTrackKeys>): IHumanLimbTrackKeys {
    return {
      body,
      limb: "leftArm",
      start: 0,
      end: 1,
      command: "test",
      keys: [
        { type: "stop", time: 0, goal: goal(0.15, 0.2), pose },
        { type: "stop", time: 1, goal: goal(0.25, 0.3), pose },
      ],
      ...props,
    };
  }
  return { body, pose, rest, goal, keys };
}

/** A refused track has no playable curve. */
function refusal(props: IHumanLimbTrackKeys): IAutoMovieMotionError {
  const result: ReturnType<typeof prepareHumanLimbTrackResult> = prepareHumanLimbTrackResult(props);
  assert.equal(result.success, false);
  assert.equal(result.value, null);
  assert.equal(result.errors.length, 1);
  const error: IAutoMovieMotionError = result.errors[0]!;
  assert.equal(error.path, error.axis);
  assert.equal(error.severity, "error");
  assert.ok(error.fix.length > 0);
  return error;
}

test("an already placed sequence builds its curves without opening the rig again", () => {
  const { body, keys }: IScene = scene();
  let openings: number = 0;
  const view: IAutoMovieMotionHumanBody = {
    ...body,
    get chains(): IAutoMovieMotionHumanBody["chains"] {
      ++openings;
      return body.chains;
    },
  };
  const track = requireMotionValue(prepareHumanLimbTrackResult(keys({
    body: view,
    keys: keys({}).keys.map((key, i): IHumanLimbKey => ({
      ...key,
      fitted: { swivel: 10 * i, twist: 5 },
    })),
  })));
  assert.equal(openings, 0);
  assert.ok(nclose(prepareReadPreparedScalar(track.swivel)(1), Math.PI / 18, 1e-12));
  assert.ok(nclose(prepareReadPreparedScalar(track.twist)(0.5), Math.PI / 36, 1e-12));
});

test("a rolling wrist keeps the material socket fixed after approach", () => {
  const { keys, pose, goal }: IScene = scene();
  const pivot = { x: 0.1, y: 0, z: 0 };
  const track = requireMotionValue(prepareHumanLimbTrackResult(keys({
    pivot,
    keys: [-0.2, -0.1, 0.1].map((x, i): IHumanLimbKey => ({
      type: "stop",
      time: i / 2,
      pose,
      fitted: { swivel: 0, twist: 0 },
      goal: {
        ...goal(0, 0),
        point: { x, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: i === 2 ? 1 : 0, w: i === 2 ? 0 : 1 },
      },
    })),
  })));
  const read = prepareReadPreparedLimbFrame(track);
  assert.ok(nclose(read(0).position.x, -0.2, 1e-12));
  for (const t of [0.5, 0.75, 1, 0.75, 0.5]) {
    const point = AutoMovieCoreRigidTransform.preparePoint(read(t))(pivot);
    assert.ok(nclose(Math.hypot(point.x, point.y, point.z), 0, 1e-12));
  }
});

test("the first biased palm turn pivots about the off-axis contact", () => {
  const { body, pose, goal }: IScene = scene();
  const project = prepareProjectHumanLimb(body, "leftArm");
  const request = goal(0.15, 0.2);
  const read = preparePoseBones(body, ["leftHand"]);
  const hand = (shown: IAutoMoviePose): IAutoMovieResolvedBone =>
    read(shown)[AutoMovieCoreBoneIndex.leftHand]!;
  const base = hand(project(pose, request, []).pose);
  const contact = { x: 0.02, y: 0, z: 0 };
  const normal = { x: 0, y: 0, z: 1 };
  function site(bone: IAutoMovieResolvedBone): IAutoMovieVector3 {
    return AutoMovieCoreVector3.add(
      bone.worldPosition,
      AutoMovieCoreQuaternion.rotateVector(bone.worldRotation, contact),
    );
  }
  const expected = site(base);
  // Undo a quarter turn about the site. Applying the bias should recover
  // the original reachable wrist, including its translation.
  const rotation = AutoMovieCoreQuaternion.multiply(
    base.worldRotation,
    AutoMovieCoreQuaternion.prepareAxisAngle(normal)(-90),
  );
  const result = project(pose, {
    ...request,
    rotation,
    point: AutoMovieCoreVector3.subtract(
      expected,
      AutoMovieCoreQuaternion.rotateVector(rotation, contact),
    ),
    contact,
    freedom: { type: "slab", normal, turn: { from: -90, to: 90 }, bias: 90 },
  }, []);
  const actual = hand(result.pose);
  assert.ok(AutoMovieCoreVector3.distance(actual.worldPosition, base.worldPosition) <=
    AutoMovieCoreFilmTolerance.REFINEMENT);
  assert.ok(AutoMovieCoreVector3.distance(site(actual), expected) <=
    AutoMovieCoreFilmTolerance.REFINEMENT);
});

test("only identical projections share a hold and a return to the entry", () => {
  const { body, pose, goal }: IScene = scene();
  const project = prepareProjectHumanLimb(body, "leftArm");
  let solves: number = 0;
  const read = prepareKeyProjection((...input: Parameters<typeof project>): IAutoMovieSeededChainFit => {
    ++solves;
    return project(...input);
  });
  const opening = read(pose, goal(0.15, 0.2), []);
  const hold = read(pose, goal(0.25, 0.3), []);
  assert.equal(read({ ...pose }, goal(0.25, 0.3), []), hold);
  assert.equal(read(pose, goal(0.15, 0.2), []), opening);
  assert.equal(solves, 2);
  const changed = goal(0.15, 0.2);
  read(pose, { ...changed, bend: { ...changed.bend, z: changed.bend.z + 0.01 } }, []);
  read(pose, goal(0.15, 0.2), ["right"]);
  assert.equal(solves, 4);
});

test("fits each key once and places the hand through the literal goals", () => {
  const { rest, keys }: IScene = scene();
  const works: IAutoMovieMotionHumanWork[] = [];
  const track: IAutoMovieMotionHumanPreparedLimb = requireMotionValue(prepareHumanLimbTrackResult(
    keys({ work: (work: IAutoMovieMotionHumanWork): void => void works.push(work) }),
  ));
  assert.equal(works.length, 2);
  assert.equal(track.limb, "leftArm");
  assert.equal("wrist" in track, false);
  const c: readonly number[] = track.position.coefficients;
  assert.ok(nclose(c[0]!, rest.x, 1e-12));
  assert.ok(nclose(c[6]!, rest.y + 0.15, 1e-12));
  assert.ok(nclose(c[12]!, rest.z + 0.2, 1e-12));
  // The segment's coefficients sum to its end on the unit interval.
  function sum(from: number): number {
    return c.slice(from, from + 6).reduce((total: number, v: number): number => total + v, 0);
  }
  assert.ok(nclose(sum(6), rest.y + 0.25, 1e-9));
  assert.ok(nclose(sum(12), rest.z + 0.3, 1e-9));
});

test("starts the swivel at the first key's own fit, in radians", () => {
  const { body, pose, goal, keys }: IScene = scene();
  const track: IAutoMovieMotionHumanPreparedLimb = requireMotionValue(prepareHumanLimbTrackResult(keys({})));
  const direct: IAutoMovieSeededChainFit = requireMotionValue(prepareFitHumanLimb(body, "leftArm")(
    pose,
    goal(0.15, 0.2),
    [],
  ));
  assert.ok(nclose(track.swivel.coefficients[0]!, (direct.seed!.swivel * Math.PI) / 180, 1e-9));
});

/** A straight hinge loses its elbow or knee plane and keeps the fitted turn. */
test("keeps finite swivel through an extended arm and leg between bent keys", () => {
  const { body }: IScene = scene();
  const resolve: ReturnType<typeof prepareResolveHumanPosture> = prepareResolveHumanPosture(body);
  const angle: number = Math.PI / 180;
  for (const [limb, middle, end] of [
    ["rightArm", "rightLowerArm", "rightHand"],
    ["rightLeg", "rightLowerLeg", "rightFoot"],
  ] as const) {
    const bones: ReturnType<typeof preparePoseBones> = preparePoseBones(body, [middle, end]);
    const track: IAutoMovieMotionHumanPreparedLimb = requireMotionValue(prepareHumanLimbTrackResult({
      body,
      limb,
      start: 0,
      end: 1,
      command: "straight limb keys",
      keys: [8, 0, 8].map((bend: number, index: number): IHumanLimbKey => {
        const pose: IAutoMoviePose = resolve({
          root: { x: 0, y: body.measure.hipHeight, z: 0 },
          yaw: 0, pitch: 0, roll: 0,
          joints: { [middle]: [bend, 0, 0] },
          limbs: {},
        }).pose;
        const placed: IAutoMovieResolvedBones = bones(pose);
        const joint: IAutoMovieResolvedBone = placed[AutoMovieCoreBoneIndex[end]]!;
        return {
          type: index === 1 ? "pass" : "stop",
          time: index / 2,
          pose,
          goal: {
            point: joint.worldPosition,
            rotation: joint.worldRotation,
            bend: placed[AutoMovieCoreBoneIndex[middle]]!.worldPosition,
            reach: "exact",
          },
        };
      }),
    }));
    const read: ReturnType<typeof prepareReadPreparedScalar> = prepareReadPreparedScalar(track.swivel);
    const straight: number = read(0.5);
    const middleOf: number = (read(0) + read(1)) / 2;
    assert.ok(Number.isFinite(straight) && Math.abs(straight - middleOf) <= angle, limb);
  }
});

test("takes an authored place curve in place of the fitted one", () => {
  const { keys }: IScene = scene();
  const authored: IAutoMovieMotionHumanPreparedCurve = {
    times: [0, 1],
    width: 3,
    degree: 0,
    coefficients: [1, 2, 3],
  };
  const seen: (readonly IHumanLimbKey[])[] = [];
  const props: IHumanLimbTrackKeys = keys({});
  const track: IAutoMovieMotionHumanPreparedLimb = requireMotionValue(prepareHumanLimbTrackResult({
    ...props,
    position: (given: readonly IHumanLimbKey[]): IAutoMovieMotionHumanPreparedCurve => {
      seen.push(given);
      return authored;
    },
  }));
  assert.equal(track.position, authored);
  assert.deepEqual(seen, [props.keys]);
});

test("a prescribed drive uses the joint frames that kept the contact fixed", () => {
  const { keys }: IScene = scene();
  const props: IHumanLimbTrackKeys = keys({});
  const rotation: IAutoMovieQuaternion = { x: 0, y: 1, z: 0, w: 0 };
  const turned: IHumanLimbKey[] = props.keys.map((key: IHumanLimbKey): IHumanLimbKey => ({
    ...key,
    goal: { ...key.goal, point: { x: -0.1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    fitted: { swivel: 0, twist: 0, wrist: { position: { x: 0.1, y: 0, z: 0 }, rotation } },
  }));
  const track: IAutoMovieMotionHumanPreparedLimb = requireMotionValue(prepareHumanLimbTrackResult({
    ...props,
    keys: turned,
    position: (given: readonly IHumanLimbKey[]): IAutoMovieMotionHumanPreparedCurve => {
      for (const { goal } of given) {
        const point: IAutoMovieVector3 = AutoMovieCoreRigidTransform.preparePoint({
          position: goal.point, rotation: goal.rotation,
        })({ x: 0.1, y: 0, z: 0 });
        assert.equal(AutoMovieCoreVector3.length(point), 0);
      }
      return { times: [0, 1], width: 3, degree: 0, coefficients: [given[0]!.goal.point.x, 0, 0] };
    },
  }));
  assert.equal(track.position.coefficients[0], 0.1);
});

test("refuses a path faster than the pace, 1.875 d / T at its peak", () => {
  const { keys }: IScene = scene();
  // A straight minimum-jerk stop-to-stop move of d = 0.1·√2 m over T = 1 s
  // peaks at 1.875 d / T (Flash and Hogan 1985).
  const peak: number = 1.875 * 0.1 * Math.SQRT2;
  const error: IAutoMovieMotionError = refusal(keys({ pace: peak * 0.98 }));
  assert.equal(error.kind, "reach");
  assert.equal(error.axis, "duration");
  requireMotionValue(prepareHumanLimbTrackResult(keys({ pace: peak * 1.02 })));
});

test("returns a duplicate key time as a curve finding without publishing a track", () => {
  const { keys }: IScene = scene();
  const original: IHumanLimbTrackKeys = keys({});
  const error: IAutoMovieMotionError = refusal(keys({
    keys: original.keys.map((key: IHumanLimbKey): IHumanLimbKey => ({ ...key, time: 0 })),
  }));
  assert.equal(error.kind, "parameter");
  assert.match(error.reason, /strictly increasing/);
});

test("refuses a goal in an absent frame and an exact goal past reach", () => {
  const { pose, goal, keys }: IScene = scene();
  const frame: IAutoMovieMotionError = refusal(
    keys({ input: "cup", keys: [{ type: "stop", time: 0, goal: goal(0.15, 0.2), pose }] }),
  );
  assert.equal(frame.kind, "parameter");
  assert.equal(frame.axis, "keys[0].frame");
  const reach: IAutoMovieMotionError = refusal(keys({
    keys: [
      { type: "stop", time: 0, goal: goal(0.15, 0.2), pose },
      { type: "stop", time: 1, goal: { ...goal(0, 3), reach: "exact" }, pose },
    ],
  }));
  assert.equal(reach.kind, "reach");
  assert.equal(reach.axis, "keys[1].leftArm.point");
  assert.ok(nclose(reach.location!.point!.z, goal(0, 3).point.z, 1e-12));
});

test("refuses a goal no elbow lays the hand on by its cause, not a degenerate chain", () => {
  const { body, pose, goal, keys }: IScene = scene();
  // The wrist asked onto its own shoulder: no hinged arm folds that far.
  const shoulder: IAutoMovieVector3 = preparePoseBones(body, ["leftUpperArm"])(pose)[
    AutoMovieCoreBoneIndex.leftUpperArm
  ]!.worldPosition;
  const error: IAutoMovieMotionError = refusal(keys({
    keys: [
      { type: "stop", time: 0, goal: goal(0.15, 0.2), pose },
      { type: "stop", time: 1, goal: { ...goal(0, 0), point: shoulder }, pose },
    ],
  }));
  assert.equal(error.kind, "reach");
  assert.equal(error.axis, "keys[1].goal");
  assert.ok(!error.reason.includes("degenerate"), error.reason);
  assert.match(error.reason, /no direction from its root/);
});
