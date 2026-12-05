import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGesture,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { FamilyCaseKit } from "../../../../../packages/motions/src/executable/cases/FamilyCaseKit";
import { prepareFrame as humanHandPrepareFrame } from "../../../../../packages/motions/src/internal/hand-placement/human-hand/prepareFrame";

/**
 * The wave's transport rates and the shoulder level of the displayed stop palm.
 *
 * Scenarios:
 *
 * 1. A wave of either hand keeps its 1.2 s stroke and transports the hand
 *    and forearm at up to 2.5 m/s, including with seeded variation.
 * 2. A stop palm of either hand faces forward at the displayed shoulder height.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The rendered wave transports the hand continuously, and the stop palm reaches shoulder level.
 * @evidence contracts/development/testing.md#behavioral-verification Samples the wave and stop through their motion entry points and reads the displayed positions from pose evaluation.
 * @evidence contracts/development/testing.md#independent-expectations Successive world positions determine the wave's transport rates, and the posed shoulder supplies an independent height for the stop palm.
 */
export function test_motions_everyday_gesture_geometry(): void {
  const { body }: FamilyCaseKit.IBody = FamilyCaseKit.body("m-average");
  for (const side of ["right", "left"] as const) {
    const wave: AutoMovieMotionHumanPerformance = perform(body, {
      kind: "wave",
      hand: side,
      ...(side === "right"
        ? {}
        : { manner: { variation: 0.5, consistency: 0.5 } }),
    });
    const start: number = FamilyCaseKit.event(wave, "strokeStart");
    const end: number = FamilyCaseKit.event(wave, "strokeEnd");
    const retract: number = FamilyCaseKit.event(wave, "retract");
    const bones = wave.bones(ACTOR);
    TestValidator.predicate(
      `${side} wave retains its stroke`,
      () => Math.abs(end - start - 1.2) < 1e-9,
    );
    for (const joint of ["LowerArm", "Hand"] as const) {
      const bone = `${side}${joint}` as const;
      const step = 1 / 120;
      function at(t: number) {
        return bones(t)[AutoMovieEngineBoneIndex[bone]]!.worldPosition;
      }
      for (const [a, b] of [
        [0, start],
        [retract, wave.end],
      ] as const) {
        let peak: number = 0;
        for (let t: number = a; t + step <= b + 1e-9; t += step)
          peak = Math.max(
            peak,
            AutoMovieEngineVector3.distance(at(t), at(t + step)) / step,
          );
        TestValidator.predicate(
          `${bone} transport stays within its rate`,
          () => peak <= WAVE_TRANSPORT_SPEED,
        );
      }
    }
    stopPalm(body, side);
  }
}
const ACTOR = "a";

const WAVE_TRANSPORT_SPEED: number = 2.5;

function stopPalm(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): void {
  const take: AutoMovieMotionHumanPerformance = perform(body, {
    kind: "stopPalm",
    hand: side,
  });
  const start: number = FamilyCaseKit.event(take, "strokeStart");
  const end: number = FamilyCaseKit.event(take, "strokeEnd");
  const bones = take.bones(ACTOR)((start + end) / 2);
  const palm = humanHandPrepareFrame(body, side, "palm", "flat")(bones);
  const shoulder =
    bones[AutoMovieEngineBoneIndex[`${side}UpperArm`]]!.worldPosition;
  TestValidator.predicate(
    `${side} palm at the displayed shoulder level`,
    () => Math.abs(palm.point.y - shoulder.y) <= 0.01 && palm.normal.z > 0.98,
  );
}

function perform(
  body: IAutoMovieMotionHumanBody,
  params: IAutoMovieMotionHumanGesture.IParams,
): AutoMovieMotionHumanPerformance {
  return new AutoMovieMotionHumanPerformance({
    seed: "everyday",
    performers: [
      {
        subject: ACTOR,
        body,
        yaw: 0,
        at: { x: 0, y: 0, z: 0 },
        proficiency: { type: "level", level: "trained" },
      },
    ],
    composition: AutoMovieMotionHumanChain.subject(ACTOR).play({
      name: "gesture",
      template: AutoMovieMotionHumanEveryday.gesture,
      params,
    }).node,
  });
}
