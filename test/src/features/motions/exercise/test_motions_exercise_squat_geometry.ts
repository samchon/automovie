import {
  AutoMovieEngineDefaultHumanoidRom,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExercise,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanWorkout } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { HumanTrunkPose } from "../../../../../packages/motions/src/compose/internal/HumanTrunkPose";
import { HumanFoot } from "../../../../../packages/motions/src/posture/internal/HumanFoot";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

const THIGH = { quarter: 60, half: 45, parallel: 0 } as const;

/**
 * Squat depth, sole support and pace on the displayed exercise.
 *
 * Scenarios:
 *
 * 1. Quarter, half and parallel depth give the prescribed thigh angles, with both
 *    soles on the floor and joints within their limits throughout.
 * 2. Changing pace preserves the pelvis path at equal phases of the movement.
 * 3. The crouch preparation reads omitted backward travel as zero.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Displayed squats reach three thigh depths, preserve phased pose across paces, and keep both sole contacts.
 * @evidence contracts/development/testing.md#behavioral-verification Samples stock quarter, half, parallel and reduced-depth squats, and compares omitted backward travel with explicit zero.
 * @evidence contracts/development/testing.md#independent-expectations Prescribed thigh angles, floor gaps and joint limits are explicit bounds. Equal shares of each span between the exercise's instants at two paces must place the pelvis at the same world point.
 */
export async function test_motions_exercise_squat_geometry(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context = motionActionContext<IAutoMovieMotionHumanExercise.IParams>(
    body,
    { kind: "squat", count: 1 },
    { seed: "exercise" },
  );
  function squat(
    params: Partial<IAutoMovieMotionHumanExercise.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    return AutoMovieMotionHumanWorkout.exercise.plan({
      ...context,
      params: { ...context.params, ...params },
    });
  }
  for (const depth of ["quarter", "half", "parallel"] as const) {
    const plan: IAutoMovieMotionHumanActionPlan = squat({ depth });
    const bottom: number =
      plan.events.find((event) => event.name === "bottom1")!.share *
      plan.duration;
    const { bones } = motionActionContext.display(body, plan.posture(bottom));
    for (const side of ["left", "right"] as const) {
      const thigh = AutoMovieEngineVector3.subtract(
        bones.get(`${side}UpperLeg`)!.worldPosition,
        bones.get(`${side}LowerLeg`)!.worldPosition,
      );
      const angle: number =
        (Math.atan2(thigh.y, Math.hypot(thigh.x, thigh.z)) * 180) / Math.PI;
      TestValidator.predicate(
        `${side} ${depth} thigh`,
        () => Math.abs(angle - THIGH[depth]) <= 5,
      );
    }
    soles(body, plan, depth);
  }

  const slow: IAutoMovieMotionHumanActionPlan = squat({
    manner: { pace: 0.75, intensity: 0.65 },
  });
  const brisk: IAutoMovieMotionHumanActionPlan = squat({
    manner: { pace: 1.25, intensity: 0.65 },
  });
  // The pose at an equal share of each span between two of the exercise's
  // instants: a pace stretches the spans, and the performer varies each one
  // by its own draw, so equal phases are equal shares of each span.
  function hips(
    plan: IAutoMovieMotionHumanActionPlan,
    span: number,
    share: number,
  ): IAutoMovieVector3 {
    const shares: number[] = [
      0,
      ...plan.events.map((event): number => event.share),
      1,
    ].sort((a: number, b: number): number => a - b);
    const at: number =
      plan.duration *
      (shares[span]! + (shares[span + 1]! - shares[span]!) * share);
    return motionActionContext
      .display(body, plan.posture(at))
      .bones.get("hips")!.worldPosition;
  }
  const spans: number = slow.events.length + 1;
  for (let span: number = 0; span < spans; ++span)
    for (const share of [0, 0.25, 0.5, 0.8, 1])
      TestValidator.predicate(
        `cadences preserve the pose at phase ${share} of span ${span}`,
        () =>
          AutoMovieEngineVector3.distance(
            hips(slow, span, share),
            hips(brisk, span, share),
          ) <= 1e-9,
      );
  soles(body, brisk, "brisk reduced-depth squat");

  const standing = context.entry.posture;
  const shape = { body, standing, depth: 0.12, pitch: 15 };
  const omitted = HumanTrunkPose.prepareCrouch(shape);
  const zero = HumanTrunkPose.prepareCrouch({ ...shape, back: 0 });
  for (const share of [0, 0.37, 1])
    TestValidator.equals(
      `omitted backward travel at ${share}`,
      omitted(standing, share),
      zero(standing, share),
    );
}

function soles(
  body: IAutoMovieMotionHumanBody,
  plan: IAutoMovieMotionHumanActionPlan,
  label: string,
): void {
  let heelGap: number = 0;
  let floorGap: number = 0;
  let overshoot: number = 0;
  for (let frame: number = 0; frame <= Math.ceil(plan.duration * 32); frame++) {
    const at: number = Math.min(frame / 32, plan.duration);
    const { bones, pose } = motionActionContext.display(body, plan.posture(at));
    for (const side of ["left", "right"] as const) {
      const sockets = HumanFoot.sockets(body, bones, side);
      const low: number = Math.min(...sockets.map(({ point }) => point.y));
      heelGap = Math.max(heelGap, sockets[0]!.point.y - low);
      floorGap = Math.max(floorGap, Math.abs(low));
    }
    for (const joint of pose.joints)
      overshoot = Math.max(
        overshoot,
        AutoMovieEngineKinematics.jointRomOvershoot(
          joint,
          AutoMovieEngineDefaultHumanoidRom[joint.bone] ?? null,
        ),
      );
  }
  TestValidator.predicate(
    `${label} soles keep heel and forefoot support`,
    () => heelGap <= HumanFoot.BEARING && floorGap <= 0.005,
  );
  TestValidator.predicate(
    `${label} stays inside joint ranges`,
    () => overshoot <= 1e-6,
  );
}
