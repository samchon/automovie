import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieSwivelNear,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";
import { HumanLimbVanishedRefusal } from "../../../../../packages/motions/src/internal/limb-chain-placement/HumanLimbVanishedRefusal";
import { mirrorHumanLimbGoal } from "../../../../../packages/motions/src/internal/bone-symmetry/mirrorHumanLimbGoal";
import { mirrorHumanPose } from "../../../../../packages/motions/src/internal/bone-symmetry/mirrorHumanPose";
import { prepareFitHumanLimb } from "../../../../../packages/motions/src/internal/arm-pose-planning/prepareFitHumanLimb";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { prepareFitted as humanLimbPairPrepareFitted } from "../../../../../packages/motions/src/internal/body-kinematics/human-limb-pair/prepareFitted";

/**
 * Continued limb fits follow the constraints their own chain uses.
 *
 * Scenarios:
 *
 * 1. Fit both ankles around a small interval and measure their velocity.
 * 2. Fit a wrist cold, refuse its disconnected continuation, and check the
 *    reported side in both single-arm and paired fits of a pose and its
 *    mirror.
 * 3. Continue a hand turn no elbow path takes, whose cold fit misses it, with the
 *    hand on its point and the turn giving way, and refuse one another elbow
 *    path takes, whose cold fit meets it.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers mirrored free-leg continuity and a disconnected wrist branch in single-arm and paired fits.
 * @evidence contracts/development/testing.md#behavioral-verification Fits both ankles across a time interval, compares the cold wrist with the continued refusal, and checks its structured and textual arm labels through both reflection boundaries.
 * @evidence contracts/development/testing.md#independent-expectations Each ankle moves upward at 1 m/s within 1e-6. The cold wrist reaches its goal while the continued wrist refuses. Reflecting the input arm also reflects the refusal's arm label.
 */
export async function test_motions_posture_limb_fit_continuation(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const performance = new AutoMovieMotionHumanPerformance({
    seed: "leg-witness",
    performers: [
      {
        subject: "a",
        body,
        at: { x: 0, y: 0, z: 0 },
        yaw: 0,
        proficiency: { type: "level", level: "trained" },
      },
    ],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      name: "stand",
      template: AutoMovieMotionHumanEveryday.stand,
      params: { hold: 1 },
    }).node,
  });
  const pose = performance.pose("a")(0);
  arm(body, pose);
  unreachable(body, pose);
  legs(body, pose);
}

/** A shifted hip swivel interval still admits the mirrored free-leg targets. */
function legs(body: IAutoMovieMotionHumanBody, pose: IAutoMoviePose): void {
  const bones = body.poseResolution.resolveMap(pose);
  const foot = bones[AutoMovieEngineBoneIndex.rightFoot]!;
  const quiet = prepareFitHumanLimb(body, "rightLeg")(
    pose,
    {
      point: foot.worldPosition,
      bend: bones[AutoMovieEngineBoneIndex.rightLowerLeg]!.worldPosition,
      rotation: foot.worldRotation,
    },
    [],
  );
  const hip: IAutoMovieVector3 =
    bones[AutoMovieEngineBoneIndex.rightUpperLeg]!.worldPosition;
  const start: IAutoMovieHumanLimbGoal = {
    point: AutoMovieEngineVector3.add(hip, { x: 0.55, y: -0.55, z: -0.15 }),
    bend: AutoMovieEngineVector3.add(hip, { x: 0, y: -0.4, z: 1 }),
    rotation: body.poseResolution.resolveMap(quiet.pose)[
      AutoMovieEngineBoneIndex.rightFoot
    ]!.worldRotation,
  };
  const interval: number = 0.0001;
  for (const side of ["right", "left"] as const) {
    const limb = `${side}Leg` as const;
    const end = `${side}Foot` as const;
    const goal = side === "right" ? start : mirrorHumanLimbGoal(start);
    const previous = prepareFitHumanLimb(body, limb)(pose, goal, []);
    const prior = previous.seed!;
    const held = body.poseResolution.resolveMap(previous.pose)[
      AutoMovieEngineBoneIndex[end]
    ]!.worldRotation;
    function sample(height: number): IAutoMovieResolvedBone {
      const point = AutoMovieEngineVector3.add(goal.point, {
        x: 0,
        y: height,
        z: 0,
      });
      const cold = prepareFitHumanLimb(body, limb)(
        pose,
        { ...goal, point, rotation: held },
        [],
      );
      const rotation = body.poseResolution.resolveMap(cold.pose)[
        AutoMovieEngineBoneIndex[end]
      ]!.worldRotation;
      const fitted = prepareFitHumanLimb(body, limb)(
        pose,
        { ...goal, point, rotation },
        [],
        undefined,
        { ...prior, tolerance: 0.0001 },
      );
      const shown = body.poseResolution.resolveMap(fitted.pose)[
        AutoMovieEngineBoneIndex[end]
      ]!;
      TestValidator.predicate(
        `${limb} keeps its branch and meets the admitted ankle target`,
        fitted.seed?.vanished === true &&
          fitted.seed.branch === prior.branch &&
          AutoMovieEngineVector3.distance(shown.worldPosition, point) <= 1e-6 &&
          AutoMovieEngineQuaternion.angle(shown.worldRotation, rotation) <=
            1e-6,
      );
      return shown;
    }
    const before = sample(0.055 - interval);
    const after = sample(0.055 + interval);
    const velocity = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(
        after.worldPosition,
        before.worldPosition,
      ),
      1 / (2 * interval),
    );
    TestValidator.predicate(
      `${limb} keeps the ankle's 1 m/s upward velocity`,
      AutoMovieEngineVector3.distance(velocity, { x: 0, y: 1, z: 0 }) <= 1e-6,
    );
  }
}

/** An arm's continued fit still refuses the disconnected wrist turn. */
function arm(body: IAutoMovieMotionHumanBody, pose: IAutoMoviePose): void {
  function goal(
    flexion: number,
    abduction: number,
    twist: number,
  ): IAutoMovieHumanLimbGoal {
    const controlled = ["rightUpperArm", "rightLowerArm", "rightHand"];
    const bones = body.poseResolution.resolveMap({
      ...pose,
      joints: [
        ...pose.joints.filter((joint) => !controlled.includes(joint.bone)),
        { bone: "rightUpperArm", flexion, abduction, twist: 0 },
        { bone: "rightLowerArm", flexion: 150, abduction: 0, twist },
        { bone: "rightHand", flexion: 0, abduction: 0, twist: 0 },
      ],
    });
    const hand = bones[AutoMovieEngineBoneIndex.rightHand]!;
    return {
      point: hand.worldPosition,
      bend: bones[AutoMovieEngineBoneIndex.rightLowerArm]!.worldPosition,
      rotation: hand.worldRotation,
    };
  }
  const first = prepareFitHumanLimb(body, "rightArm")(
    pose,
    goal(145, 110, 0),
    [],
  );
  const next = goal(-20, 0, -80);
  const cold = prepareFitHumanLimb(body, "rightArm")(pose, next, []);
  const hand = body.poseResolution.resolveMap(cold.pose)[
    AutoMovieEngineBoneIndex.rightHand
  ]!;
  const near: IAutoMovieSwivelNear = { ...first.seed!, tolerance: 0.0001 };
  TestValidator.predicate(
    "the arm reaches the next hand turn cold",
    first.seed?.admitted !== undefined &&
      cold.seed?.admitted !== undefined &&
      AutoMovieEngineVector3.distance(hand.worldPosition, next.point) <=
        0.001 &&
      AutoMovieEngineQuaternion.angle(hand.worldRotation, next.rotation!) <=
        Math.PI / 180,
  );
  TestValidator.predicate(
    "the arm's earlier wrist arc cannot continue to that turn",
    refused(() =>
      prepareFitHumanLimb(body, "rightArm")(pose, next, [], undefined, near),
    ) === "rightArm",
  );

  function refused(fit: () => unknown): "leftArm" | "rightArm" {
    try {
      fit();
    } catch (error) {
      if (
        error instanceof HumanLimbVanishedRefusal &&
        error.kind === "reach" &&
        error.axis === "rotation" &&
        (error.value === "leftArm" || error.value === "rightArm") &&
        error.reason.includes(error.value)
      )
        return error.value;
      throw error;
    }
    throw new Error("Expected the disconnected hand turn to refuse");
  }
  const image: IAutoMoviePose = mirrorHumanPose(pose);
  const reflected: IAutoMovieHumanLimbGoal = mirrorHumanLimbGoal(next);
  const bones = body.poseResolution.resolveMap(pose);
  const other: IAutoMovieHumanLimbGoal = {
    point: bones[AutoMovieEngineBoneIndex.leftHand]!.worldPosition,
    bend: bones[AutoMovieEngineBoneIndex.leftLowerArm]!.worldPosition,
  };
  TestValidator.equals(
    "each refusal reports the arm in the caller's pose",
    [
      refused(() =>
        prepareFitHumanLimb(body, "rightArm")(pose, next, [], undefined, near),
      ),
      refused(() =>
        prepareFitHumanLimb(body, "leftArm")(
          image,
          reflected,
          [],
          undefined,
          near,
        ),
      ),
      refused(() =>
        humanLimbPairPrepareFitted(body)(
          pose,
          { left: other, right: next },
          { right: near },
        ),
      ),
      refused(() =>
        humanLimbPairPrepareFitted(body)(
          image,
          { left: reflected, right: mirrorHumanLimbGoal(other) },
          { left: near },
        ),
      ),
    ],
    ["rightArm", "leftArm", "rightArm", "leftArm"],
  );
}

/**
 * An arm's continued fit tells a hand turn no elbow path takes from one that
 * another elbow path takes (`IAutoMovieSwivelSeed.unreached`): the cold fit of
 * the first misses the turn and the continued arm gives way on its own seed,
 * the cold fit of the second meets it and the continued arm refuses the jump.
 * Guards the refusal of a turn no path takes, which stopped a sheathing hand
 * 1.6 degrees short of its turn.
 */
function unreachable(
  body: IAutoMovieMotionHumanBody,
  pose: IAutoMoviePose,
): void {
  function goal(
    flexion: number,
    abduction: number,
    elbow: number,
    axis: IAutoMovieVector3,
    turn: number,
  ): IAutoMovieHumanLimbGoal {
    const controlled = ["rightUpperArm", "rightLowerArm", "rightHand"];
    const bones = body.poseResolution.resolveMap({
      ...pose,
      joints: [
        ...pose.joints.filter((joint) => !controlled.includes(joint.bone)),
        { bone: "rightUpperArm", flexion, abduction, twist: 0 },
        { bone: "rightLowerArm", flexion: elbow, abduction: 0, twist: 0 },
        { bone: "rightHand", flexion: 0, abduction: 0, twist: 0 },
      ],
    });
    const hand = bones[AutoMovieEngineBoneIndex.rightHand]!;
    return {
      point: hand.worldPosition,
      bend: bones[AutoMovieEngineBoneIndex.rightLowerArm]!.worldPosition,
      rotation: AutoMovieEngineQuaternion.multiply(
        hand.worldRotation,
        AutoMovieEngineQuaternion.prepareAxisAngle(axis)(turn),
      ),
    };
  }
  function read(
    flexion: number,
    abduction: number,
    elbow: number,
    axis: IAutoMovieVector3,
    turn: number,
  ): {
    miss: number;
    asked: IAutoMovieHumanLimbGoal;
    continued: () => ReturnType<ReturnType<typeof prepareFitHumanLimb>>;
  } {
    const first = prepareFitHumanLimb(body, "rightArm")(
      pose,
      goal(flexion, abduction, elbow, axis, 0),
      [],
    );
    const asked = goal(flexion, abduction, elbow, axis, turn);
    const cold = prepareFitHumanLimb(body, "rightArm")(pose, asked, []);
    return {
      miss: AutoMovieEngineQuaternion.angle(
        body.poseResolution.resolveMap(cold.pose)[
          AutoMovieEngineBoneIndex.rightHand
        ]!.worldRotation,
        asked.rotation!,
      ),
      asked,
      continued: () =>
        prepareFitHumanLimb(body, "rightArm")(pose, asked, [], undefined, {
          ...first.seed!,
          tolerance: 0.0001,
        }),
    };
  }
  // No elbow path takes the turn: the arm continues on its own seed, the
  // hand on its point and the turn giving way.
  const none = read(0, 10, 90, { x: 0, y: 1, z: 0 }, -90);
  const given = none.continued();
  TestValidator.predicate(
    "a turn no elbow path takes gives way on the continued arm",
    none.miss > (10 * Math.PI) / 180 &&
      given.seed?.vanished === true &&
      given.seed.unreached === true &&
      AutoMovieEngineVector3.distance(
        body.poseResolution.resolveMap(given.pose)[
          AutoMovieEngineBoneIndex.rightHand
        ]!.worldPosition,
        none.asked.point,
      ) <= 0.001,
  );
  // Another elbow path takes the turn: the continued arm refuses the jump.
  const other = read(60, 20, 10, { x: 1, y: 0, z: 0 }, 180);
  let jumped: string = "";
  try {
    other.continued();
  } catch (error) {
    if (!(error instanceof HumanLimbVanishedRefusal)) throw error;
    jumped = error.reason;
  }
  TestValidator.predicate(
    "a turn on another elbow path refuses",
    other.miss <= 1e-6 &&
      jumped.includes("the next lies on another elbow path"),
  );
}
