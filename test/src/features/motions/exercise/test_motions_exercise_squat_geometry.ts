import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExercise,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanTrunk } from "../../../../../packages/motions/src/compose/internal/AutoMovieMotionHumanTrunk";
import { FamilyCaseKit } from "../../../../../packages/motions/src/executable/cases/FamilyCaseKit";
import { everydayVerdicts } from "../../../../../packages/motions/src/executable/cases/internal/everydayVerdicts";
import { HumanFoot } from "../../../../../packages/motions/src/posture/internal/HumanFoot";

const ACTOR = "a";
const THIGH = { quarter: 60, half: 45, parallel: 0 } as const;

/**
 * Squat depth, sole support and pace on the displayed exercise.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Displayed squats reach three thigh depths, preserve phased pose across paces, and keep both sole contacts.
 * @evidence contracts/development/testing.md#behavioral-verification Samples stock quarter, half, parallel and reduced-depth squats, and compares omitted backward travel with explicit zero.
 * @evidence contracts/development/testing.md#independent-expectations Prescribed thigh angles, floor gaps and joint limits are explicit bounds. Equal shares of each span between the exercise's instants at two paces must place the pelvis at the same world point.
 */
export function test_motions_exercise_squat_geometry(): void {
  const { body }: FamilyCaseKit.IBody = FamilyCaseKit.body("m-average");
  for (const depth of ["quarter", "half", "parallel"] as const) {
    const take: AutoMovieMotionHumanPerformance = squat(body, { depth });
    const bottom: number = FamilyCaseKit.event(take, "bottom1");
    const bones = take.bones(ACTOR, bottom);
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
    soles(body, take, depth);
  }

  const slow: AutoMovieMotionHumanPerformance = squat(body, {
    manner: { pace: 0.75, intensity: 0.65 },
  });
  const brisk: AutoMovieMotionHumanPerformance = squat(body, {
    manner: { pace: 1.25, intensity: 0.65 },
  });
  // The pose at an equal share of each span between two of the exercise's
  // instants: a pace stretches the spans, and the performer varies each one
  // by its own draw, so equal phases are equal shares of each span.
  function hips(
    take: AutoMovieMotionHumanPerformance,
    span: number,
    share: number,
  ) {
    const plan = take.segments(ACTOR)[0]!.plan;
    const shares: number[] = [
      0,
      ...plan.events.map((event): number => event.share),
      1,
    ].sort((a: number, b: number): number => a - b);
    const at: number =
      plan.duration *
      (shares[span]! + (shares[span + 1]! - shares[span]!) * share);
    return take.bones(ACTOR, at).get("hips")!.worldPosition;
  }
  const spans: number = slow.segments(ACTOR)[0]!.plan.events.length + 1;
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

  const standing = slow.posture(ACTOR, 0);
  const shape = { body, standing, depth: 0.12, pitch: 15 };
  const omitted = AutoMovieMotionHumanTrunk.prepareCrouch(shape);
  const zero = AutoMovieMotionHumanTrunk.prepareCrouch({ ...shape, back: 0 });
  for (const share of [0, 0.37, 1])
    TestValidator.equals(
      `omitted backward travel at ${share}`,
      omitted(standing, share),
      zero(standing, share),
    );
}

function soles(
  body: IAutoMovieMotionHumanBody,
  take: AutoMovieMotionHumanPerformance,
  label: string,
): void {
  let heelGap: number = 0;
  let floorGap: number = 0;
  for (let frame: number = 0; frame <= Math.ceil(take.duration * 32); frame++) {
    const bones = take.bones(ACTOR, Math.min(frame / 32, take.duration));
    for (const side of ["left", "right"] as const) {
      const sockets = HumanFoot.sockets(body, bones, side);
      const low: number = Math.min(...sockets.map(({ point }) => point.y));
      heelGap = Math.max(heelGap, sockets[0]!.point.y - low);
      floorGap = Math.max(floorGap, Math.abs(low));
    }
  }
  TestValidator.predicate(
    `${label} soles keep heel and forefoot support`,
    () => heelGap <= HumanFoot.BEARING && floorGap <= 0.005,
  );
  TestValidator.predicate(
    `${label} stays inside joint ranges`,
    () => everydayVerdicts.overshoot(take, ACTOR) <= 1e-6,
  );
}

function squat(
  body: IAutoMovieMotionHumanBody,
  params: Omit<IAutoMovieMotionHumanExercise.IParams, "kind">,
): AutoMovieMotionHumanPerformance {
  return new AutoMovieMotionHumanPerformance({
    seed: "exercise",
    performers: [
      {
        subject: ACTOR,
        body,
        yaw: 0,
        at: { x: 0, y: 0, z: 0 },
        proficiency: { level: "trained" },
      },
    ],
    composition: AutoMovieMotionHumanChain.subject(ACTOR).exercise({
      kind: "squat",
      count: 1,
      ...params,
    }).node,
  });
}
