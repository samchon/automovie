import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { trajectoryArmGoal } from "../../../../../packages/motions/src/internal/arm-placement/trajectoryArmGoal";
import { preparePoseBones } from "../../../../../packages/motions/src/internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../../../../packages/motions/src/internal/body-kinematics/prepareResolveHumanPosture";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { syntheticHumanPlan } from "../../internal/synthetic/syntheticHumanPlan";
import { vclose } from "../../internal/vclose";

/**
 * A fixed-clock arm route can stop at its laid certificate.
 *
 * Scenarios:
 *
 * 1. A fixed wrist site stays held across the join of two certified spans and
 *    through out-of-order reads.
 * 2. A moving site follows the wrist as the elbow flexes another ten degrees
 *    over the second span's quarter second. A 20 mm/s limit refuses its clock.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the held site across two spans and the failing fixed-clock pace.
 * @evidence contracts/development/testing.md#behavioral-verification Composes the real arm-goal route on a stored body, reads the resolved wrist across its join, and checks the typed refusal from its moving site.
 * @evidence contracts/development/testing.md#independent-expectations The held goal is the entry wrist. Ten degrees of elbow flexion on the fixed body requires the wrist to cover the forearm's ten-degree arc in 0.25 s, beyond the declared 20 mm/s.
 */
export async function test_motions_compose_arm_certificate(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: body.measure.hipHeight, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: { rightUpperArm: [0, 30, 0], rightLowerArm: [30, 0, 0] },
    limbs: {},
  };
  const resolve = prepareResolveHumanPosture(body);
  const bones = preparePoseBones(body, ["rightLowerArm", "rightHand"]);
  const pose: IAutoMoviePose = resolve(standing).pose;
  const placed = bones(pose);
  const wrist: IAutoMovieVector3 =
    placed[AutoMovieEngineBoneIndex.rightHand]!.worldPosition;
  const elbow: IAutoMovieVector3 =
    placed[AutoMovieEngineBoneIndex.rightLowerArm]!.worldPosition;
  const join: number = 0.25;
  const end: number = 0.5;
  function trace(turn: number): IAutoMovieMotionHumanActionPlan {
    return trajectoryArmGoal({
      context: { body, entry: { pose } },
      side: "right",
      plan: {
        ...syntheticHumanPlan({ duration: end, posture: standing }),
        posture: (t: number): IAutoMovieMotionHumanPosture => {
          const flexion: number = (turn * Math.max(0, t - join)) / (end - join);
          const point: IAutoMovieVector3 =
            flexion === 0
              ? wrist
              : bones(
                  resolve({
                    ...standing,
                    joints: {
                      ...standing.joints,
                      rightLowerArm: [30 + flexion, 0, 0],
                    },
                  }).pose,
                )[AutoMovieEngineBoneIndex.rightHand]!.worldPosition;
          return {
            ...standing,
            limbs: {
              rightArm: { point, bend: elbow },
            },
          };
        },
      },
      span: { start: 0, ready: 0, relax: join, end: join },
      transports: [{ start: join, ready: join, relax: end, end }],
      certificateOnly: true,
      pace: (): number => 0.02,
    });
  }

  const held: IAutoMovieMotionHumanActionPlan = trace(0);
  const prepared: IAutoMovieMotionHumanActionPlan = held.prepare?.() ?? held;
  TestValidator.predicate("the wrist stays on the site across both spans", () =>
    [0.4, 0, join, 0.125].every((t: number): boolean =>
      vclose(
        bones(resolve(prepared.posture(t)).pose)[
          AutoMovieEngineBoneIndex.rightHand
        ]!.worldPosition,
        wrist,
        1e-3,
      ),
    ),
  );

  const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => {
      const moving: IAutoMovieMotionHumanActionPlan = trace(10);
      return moving.prepare?.() ?? moving;
    },
  );
  TestValidator.equals(
    "the second span refuses its authored clock",
    [refusal?.kind, refusal?.axis, refusal?.value, refusal?.feasible],
    ["reach", "duration", end - join, null],
  );
  TestValidator.predicate(
    "the refusal identifies the measured speed",
    refusal?.reason.includes("m/s") === true,
  );
}
