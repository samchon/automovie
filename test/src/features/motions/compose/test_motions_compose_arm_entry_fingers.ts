import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanReach } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanBend } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanBend";
import { composeMotionHumanAction } from "../../../../../packages/motions/src/internal/phase-clock/composeMotionHumanAction";
import { humanArmCarryCarried } from "../../../../../packages/motions/src/internal/arm-trajectory/humanArmCarryCarried";
import { HumanHandShape } from "../../../../../packages/motions/src/internal/hand-kinematics/presets/HumanHandShape";
import { preparePoseBones } from "../../../../../packages/motions/src/internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../../../../packages/motions/src/internal/body-kinematics/prepareResolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";
import { linearMotionClock } from "../../internal/synthetic/linearMotionClock";
import { syntheticHumanPlan } from "../../internal/synthetic/syntheticHumanPlan";

/**
 * A planned arm leaves its rest with the hand the action is entered with: at
 * the span's first instant the plan reads and plays the fingers of the entry
 * pose its rest angles come from, not the hand the action shapes later.
 *
 * The average man enters with his right hand closed in a fist, the right arm
 * hanging abducted 15 degrees; the action's own posture gives that hand no
 * finger state, so its base hand is the resolved standing posture's. The right
 * hand reaches 0.25 m up and 0.25 m forward over 0.2 to 0.8 s, holds to 1.4 s
 * and returns by 1.8 s.
 *
 * Scenarios:
 *
 * 1. At the span's first instant, 0.2 s, every right finger joint the action shows
 *    is the entry fist's.
 * 2. On the hold, 1.1 s, every right finger joint is the action's own base hand's.
 */
export async function test_motions_compose_arm_entry_fingers(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: body.measure.hipHeight, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: { rightUpperArm: [0, ABDUCTION, 0] },
    limbs: {},
  };
  // The pose the action is entered from: the same stance with a fist.
  const entry: IAutoMoviePose = prepareResolveHumanPosture(body)({
    ...standing,
    joints: { ...standing.joints, ...HumanHandShape("right", "fist") },
  }).pose;
  const readAngles = AutoMovieMotionHumanReach.prepareAngles("right");
  const rest: IAutoMovieMotionHumanArmAngles.IAngles =
    readAngles(entry);
  const own: IAutoMovieMotionHumanArmAngles.IAngles =
    readAngles(prepareResolveHumanPosture(body)(standing).pose);
  const hang: IAutoMovieVector3 = preparePoseBones(body)(
    entry,
  )[AutoMovieEngineBoneIndex.rightHand]!.worldPosition;
  const goal: IAutoMovieHumanLimbGoal = {
    point: { x: hang.x, y: hang.y + 0.25, z: hang.z + 0.25 },
    bend: AutoMovieMotionHumanBend.prepareHang(body, "right")(standing),
  };
  const clock: IAutoMovieMotionClock = linearMotionClock(2, [
    { name: "reach", time: 0.2 },
    { name: "ready", time: 0.8 },
    { name: "relax", time: 1.4 },
    { name: "back", time: 1.8 },
  ]);
  const plan: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
    base: syntheticHumanPlan({ duration: 2, posture: standing }),
    clock,
    primitives: [
      humanArmCarryCarried({
        body,
        side: "right",
        start: 0,
        end: 2,
        rest,
        span: { start: 0.2, ready: 0.8, relax: 1.4, end: 1.8 },
        weight: clock.envelope(["reach", "ready"], ["relax", "back"]),
        goal: (): IAutoMovieHumanLimbGoal => goal,
      }),
    ],
  });
  // Whether every finger joint the posture writes at a second is the hand's.
  function shows(
    seconds: number,
    hand: IAutoMovieMotionHumanArmAngles.IAngles["fingers"],
  ): boolean {
    const joints: IAutoMovieMotionHumanPosture["joints"] =
      plan.posture(seconds).joints;
    const bones: AutoMovieHumanoidBone[] = Object.keys(
      hand ?? {},
    ) as AutoMovieHumanoidBone[];
    return (
      bones.length !== 0 &&
      bones.every((bone: AutoMovieHumanoidBone): boolean => {
        const shown: readonly number[] | undefined = joints[bone];
        const asked: readonly number[] = hand![bone]!;
        return (
          shown !== undefined &&
          shown.every((v: number, i: number): boolean =>
            nclose(v, asked[i]!, 1e-9),
          )
        );
      })
    );
  }

  // 1. The entry's fist at the first instant.
  TestValidator.predicate(
    "the first instant shows the entry's fist",
    shows(0.2, rest.fingers),
  );

  // 2. The action's own hand on the hold.
  TestValidator.predicate(
    "the hold shows the action's own hand",
    shows(1.1, own.fingers) && !shows(1.1, rest.fingers),
  );
}

/**
 * The resting shoulder's abduction, degrees: enough to hold the upper arm off
 * the trunk's colliders, as `test_motions_compose_arm_carried` hangs it.
 */
const ABDUCTION: number = 15;
