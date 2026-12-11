import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanWork,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieSeededChainFit,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionHumanBody } from "../test/human/motionHumanBody";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareFitHumanLimb } from "../arm-pose-planning/prepareFitHumanLimb";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { prepareReadPreparedScalar } from "../prepared-track-sampling/prepareReadPreparedScalar";
import type { IHumanLimbKey } from "./IHumanLimbKey";
import type { IHumanLimbTrackKeys } from "./IHumanLimbTrackKeys";
import { prepareHumanLimbTrack } from "./prepareHumanLimbTrack";

/** The average man's left hand at rest, and keys lifting and reaching it. */
function scene(): {
  body: IAutoMovieMotionHumanBody;
  pose: IAutoMoviePose;
  rest: IAutoMovieVector3;
  goal: (lift: number, reach: number) => IAutoMovieHumanLimbGoal & { rotation: IAutoMovieQuaternion };
  keys: (props: Partial<IHumanLimbTrackKeys>) => IHumanLimbTrackKeys;
} {
  const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
  const pose: IAutoMoviePose = prepareResolveHumanPosture(body)({
    root: { x: 0, y: body.measure.hipHeight, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  }).pose;
  const bones = preparePoseBones(body, ["leftHand", "leftLowerArm"])(pose);
  const rest: IAutoMovieVector3 = bones[AutoMovieEngineBoneIndex.leftHand]!.worldPosition;
  const rotation: IAutoMovieQuaternion = bones[AutoMovieEngineBoneIndex.leftHand]!.worldRotation;
  const elbow: IAutoMovieVector3 = bones[AutoMovieEngineBoneIndex.leftLowerArm]!.worldPosition;
  const goal = (lift: number, reach: number): IAutoMovieHumanLimbGoal & { rotation: IAutoMovieQuaternion } => ({
    point: { x: rest.x, y: rest.y + lift, z: rest.z + reach },
    bend: { x: elbow.x + 0.1, y: elbow.y, z: elbow.z - 0.1 },
    rotation,
  });
  const keys = (props: Partial<IHumanLimbTrackKeys>): IHumanLimbTrackKeys => ({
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
  });
  return { body, pose, rest, goal, keys };
}

/** The refusal's kind and axis, or "none". */
function refusal(run: () => unknown): string {
  try {
    run();
  } catch (error: unknown) {
    assert.ok(error instanceof AutoMovieMotionHumanRefusal);
    return `${error.kind} ${error.axis}`;
  }
  return "none";
}

test("fits each key once and places the hand through the literal goals", () => {
  const { rest, keys } = scene();
  const works: IAutoMovieMotionHumanWork[] = [];
  const track: IAutoMovieMotionHumanPreparedLimb = prepareHumanLimbTrack(
    keys({ work: (work: IAutoMovieMotionHumanWork): void => void works.push(work) }),
  );
  assert.equal(works.length, 2);
  assert.equal(track.limb, "leftArm");
  assert.equal("wrist" in track, false);
  const c: readonly number[] = track.position.coefficients;
  assert.ok(nclose(c[0]!, rest.x, 1e-12));
  assert.ok(nclose(c[6]!, rest.y + 0.15, 1e-12));
  assert.ok(nclose(c[12]!, rest.z + 0.2, 1e-12));
  // The segment's coefficients sum to its end on the unit interval.
  const sum = (from: number): number =>
    c.slice(from, from + 6).reduce((total: number, v: number): number => total + v, 0);
  assert.ok(nclose(sum(6), rest.y + 0.25, 1e-9));
  assert.ok(nclose(sum(12), rest.z + 0.3, 1e-9));
});

test("starts the swivel at the first key's own fit, in radians", () => {
  const { body, pose, goal, keys } = scene();
  const track: IAutoMovieMotionHumanPreparedLimb = prepareHumanLimbTrack(keys({}));
  const direct: IAutoMovieSeededChainFit = prepareFitHumanLimb(body, "leftArm")(
    pose,
    goal(0.15, 0.2),
    [],
  );
  assert.ok(nclose(track.swivel.coefficients[0]!, (direct.seed!.swivel * Math.PI) / 180, 1e-9));
});

/** A straight hinge loses its elbow or knee plane and keeps the fitted turn. */
test("keeps finite swivel through an extended arm and leg between bent keys", () => {
  const { body } = scene();
  const resolve = prepareResolveHumanPosture(body);
  const angle = Math.PI / 180;
  for (const [limb, middle, end] of [
    ["rightArm", "rightLowerArm", "rightHand"],
    ["rightLeg", "rightLowerLeg", "rightFoot"],
  ] as const) {
    const bones = preparePoseBones(body, [middle, end]);
    const track = prepareHumanLimbTrack({
      body,
      limb,
      start: 0,
      end: 1,
      command: "straight limb keys",
      keys: [8, 0, 8].map((bend, index): IHumanLimbKey => {
        const pose = resolve({
          root: { x: 0, y: body.measure.hipHeight, z: 0 },
          yaw: 0, pitch: 0, roll: 0,
          joints: { [middle]: [bend, 0, 0] },
          limbs: {},
        }).pose;
        const placed = bones(pose);
        const joint = placed[AutoMovieEngineBoneIndex[end]]!;
        return {
          type: index === 1 ? "pass" : "stop",
          time: index / 2,
          pose,
          goal: {
            point: joint.worldPosition,
            rotation: joint.worldRotation,
            bend: placed[AutoMovieEngineBoneIndex[middle]]!.worldPosition,
            reach: "exact",
          },
        };
      }),
    });
    const read = prepareReadPreparedScalar(track.swivel);
    const straight = read(0.5);
    const middleOf = (read(0) + read(1)) / 2;
    assert.ok(Number.isFinite(straight) && Math.abs(straight - middleOf) <= angle, limb);
  }
});

test("takes an authored place curve in place of the fitted one", () => {
  const { keys } = scene();
  const authored: IAutoMovieMotionHumanPreparedCurve = {
    times: [0, 1],
    width: 3,
    degree: 0,
    coefficients: [1, 2, 3],
  };
  const seen: (readonly IHumanLimbKey[])[] = [];
  const props: IHumanLimbTrackKeys = keys({});
  const track: IAutoMovieMotionHumanPreparedLimb = prepareHumanLimbTrack({
    ...props,
    position: (given: readonly IHumanLimbKey[]): IAutoMovieMotionHumanPreparedCurve => {
      seen.push(given);
      return authored;
    },
  });
  assert.equal(track.position, authored);
  assert.deepEqual(seen, [props.keys]);
});

test("refuses a path faster than the pace, 1.875 d / T at its peak", () => {
  const { keys } = scene();
  // A straight minimum-jerk stop-to-stop move of d = 0.1·√2 m over T = 1 s
  // peaks at 1.875 d / T (Flash and Hogan 1985).
  const peak: number = 1.875 * 0.1 * Math.SQRT2;
  assert.equal(refusal(() => prepareHumanLimbTrack(keys({ pace: peak * 0.98 }))), "reach duration");
  assert.equal(refusal(() => prepareHumanLimbTrack(keys({ pace: peak * 1.02 }))), "none");
});

test("refuses a goal in an absent frame and an exact goal past reach", () => {
  const { pose, goal, keys } = scene();
  assert.equal(
    refusal(() =>
      prepareHumanLimbTrack(
        keys({ input: "cup", keys: [{ type: "stop", time: 0, goal: goal(0.15, 0.2), pose }] }),
      ),
    ),
    "parameter keys[0].frame",
  );
  assert.ok(
    refusal(() =>
      prepareHumanLimbTrack(
        keys({
          keys: [
            { type: "stop", time: 0, goal: goal(0.15, 0.2), pose },
            { type: "stop", time: 1, goal: { ...goal(0, 3), reach: "exact" }, pose },
          ],
        }),
      ),
    ).startsWith("reach keys[1]."),
  );
});

test("refuses a goal no elbow lays the hand on by its cause, not a degenerate chain", () => {
  const { body, pose, goal, keys } = scene();
  // The wrist asked onto its own shoulder: no hinged arm folds that far.
  const shoulder: IAutoMovieVector3 = preparePoseBones(body, ["leftUpperArm"])(pose)[
    AutoMovieEngineBoneIndex.leftUpperArm
  ]!.worldPosition;
  try {
    prepareHumanLimbTrack(
      keys({
        keys: [
          { type: "stop", time: 0, goal: goal(0.15, 0.2), pose },
          { type: "stop", time: 1, goal: { ...goal(0, 0), point: shoulder }, pose },
        ],
      }),
    );
  } catch (error: unknown) {
    assert.ok(error instanceof AutoMovieMotionHumanRefusal);
    assert.equal(`${error.kind} ${error.axis}`, "reach keys[1].goal");
    assert.ok(!error.reason.includes("degenerate"), error.reason);
    return;
  }
  assert.fail("a hand goal on its own shoulder was fitted");
});
