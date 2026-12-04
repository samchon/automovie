import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { FamilyCaseKit } from "../../../../../packages/motions/src/executable/cases/FamilyCaseKit";
import { humanFrameForward } from "../../../../../packages/motions/src/internal/floor-support/crawl/humanFrameForward";
import { prepareSurfaceSwim } from "../../../../../packages/motions/src/internal/surface-swim/prepareSurfaceSwim";

const ACTOR = "a";
const CLEARANCE = 0.02;
const SEED = "supine clearance";
// The trained two-level timing law (Wing and Kristofferson 1973): the
// coefficient of variation and the motor term at the smoothstep 20/27 of the
// trained level, between 7 % and 2.5 % and between 25 ms and 10 ms.
const CV: number = 0.07 + (0.025 - 0.07) * (20 / 27);
const MOTOR: number = 0.025 + (0.01 - 0.025) * (20 / 27);

/**
 * Surface backstroke and floating keep the mouth above the water across a
 * cycle.
 *
 * Scenarios:
 *
 * 1. Two backstroke cycles travel head-first at the authored distance per cycle.
 * 2. Two float cycles hold the initial position. Both bouts keep the same
 *    minimum breathing clearance, keep the hips submerged and publish no
 *    support contacts.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines open-water contact absence, mouth clearance and root travel during backstroke and float across body fixtures.
 * @evidence contracts/development/testing.md#behavioral-verification Plays two complete cycles of each mode on six stored rigs at two water levels and samples resolved mouth and hips at a 240 Hz grid.
 * @evidence contracts/development/testing.md#independent-expectations The two-level timing law bounds the performed cycle near the authored one, and stroke two falls at one period. The minimum measured clearance equals 20 mm, hips remain more than 30 mm submerged, and the full root path follows the specified backward speed for backstroke and stays fixed for float.
 */
export function test_motions_sport_swim_supine_clearance(): void {
  for (const [id, yaw, water] of [
    ["m-average", 0, 0.8],
    ["m-short", -25, 1.2],
    ["m-large", 30, 0.8],
    ["f-average", 95, 1.2],
    ["f-small", -80, 0.8],
    ["f-tall", 0, 1.2],
  ] as const) {
    const { body }: FamilyCaseKit.IBody = FamilyCaseKit.body(id);
    const mouth = body.surfaces.regions.mouth;
    for (const [kind, nominal, authored] of [
      ["backstroke", 1.4, 1],
      ["float", 2, 0],
    ] as const) {
      const take: AutoMovieMotionHumanPerformance =
        new AutoMovieMotionHumanPerformance({
          seed: SEED,
          performers: [
            {
              subject: ACTOR,
              body,
              yaw,
              at: { x: 0.5, y: 0, z: -0.2 },
              proficiency: { type: "level", level: "trained" },
            },
          ],
          composition: AutoMovieMotionHumanChain.subject(ACTOR).play({
            name: "swim",
            anchor: "bout",
            template: prepareSurfaceSwim,
            params: { kind, water, count: 2 },
          }).node,
        });
      // A trained swimmer's two cycles at one rate: each the stroke's
      // authored cycle varied by the two-level timing law, so within four
      // spreads of it, and the hips cover one cycle's distance in one cycle.
      const period: number = take.end / 2;
      const speed: number = (authored * nominal) / period;
      const spread: number = Math.sqrt(MOTOR ** 2 + (CV * nominal) ** 2);
      const segment = take.segments(ACTOR)[0]!;
      TestValidator.predicate(
        `${id} ${kind} clock and open water`,
        () =>
          Math.abs(period - nominal) < 4 * spread &&
          Math.abs(take.time({ of: "bout", event: "stroke2" }) - period) < 1e-9 &&
          segment.motion.contacts.length === 0,
      );

      const frames = take.bones(ACTOR);
      const start = frames(0);
      const direction = humanFrameForward(yaw);
      const hip = start[AutoMovieEngineBoneIndex.hips]!.worldPosition;
      const steps: number = Math.ceil(take.end * 240);
      let clearance: number = Infinity;
      let hipDepth: number = Infinity;
      let drift: number = 0;
      for (let i: number = 0; i <= steps; ++i) {
        const t: number = (take.end * i) / steps;
        const display = frames(t);
        const head = display[AutoMovieEngineBoneIndex[mouth.bone]]!;
        const lips: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          head.worldPosition,
          AutoMovieEngineQuaternion.rotateVector(
            head.worldRotation,
            mouth.point,
          ),
        );
        clearance = Math.min(clearance, lips.y - water);
        const moved: IAutoMovieVector3 =
          display[AutoMovieEngineBoneIndex.hips]!.worldPosition;
        hipDepth = Math.min(hipDepth, water - moved.y);
        const expected: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          hip,
          AutoMovieEngineVector3.scale(direction, -speed * t),
        );
        drift = Math.max(
          drift,
          AutoMovieEngineVector3.distance(moved, expected),
        );
      }
      TestValidator.predicate(
        `${id} ${kind} breathes throughout both cycles`,
        () =>
          Math.abs(clearance - CLEARANCE) < 1e-6 &&
          hipDepth > 0.03 &&
          drift < 1e-6,
      );
    }
  }
}
