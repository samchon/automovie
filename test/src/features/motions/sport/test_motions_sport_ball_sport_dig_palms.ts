import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanAuditSkin } from "../../../../../packages/motions/src/audit/internal/AutoMovieMotionHumanAuditSkin";
import { HumanColliders } from "../../../../../packages/motions/src/posture/internal/HumanColliders";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";

/**
 * A volleyball dig joins the hands face to face: the two palms meet solid to
 * solid on the platform's line, each standing its hand's reach past its palm
 * off that line, rather than laying both palm points on one point, where the
 * hands passed 13 mm into each other.
 *
 * On the stored m-average body, one dig, read at 30 Hz over the whole dig:
 *
 * 1. The two hands' colliders never pass into each other beyond the skin's give
 *    (`AutoMovieMotionHumanAuditSkin.BUILT`, 10 mm), the depth a camera reads
 *    as a touch.
 * 2. At the dig's middle the hands' colliders are within 5 mm of touching.
 */
export async function test_motions_sport_ball_sport_dig_palms(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const performance: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "dig",
      performers: [
        {
          subject: "a",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { level: "trained" },
        },
      ],
      composition: AutoMovieMotionHumanChain.subject("a").ballSport({
        kind: "dig",
      }).node,
    });
  function gap(seconds: number): number {
    const placed: IAutoMovieMotionHumanColliders.IPlaced[] =
      HumanColliders.placed(body, performance.bones("a", seconds));
    const hand = (
      side: "left" | "right",
    ): IAutoMovieMotionHumanColliders.IPlaced =>
      placed.find(
        (p: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
          p.bone === `${side}Hand`,
      )!;
    let least: number = Infinity;
    for (const a of hand("left").shapes)
      for (const b of hand("right").shapes)
        least = Math.min(
          least,
          AutoMovieEnginePhysics.shapePairContact(
            hand("left").pose,
            a,
            hand("right").pose,
            b,
          ).distance,
        );
    return least;
  }

  // 1.
  let deepest: number = 0;
  for (let t: number = 0; t <= performance.duration; t += 1 / 30)
    deepest = Math.max(deepest, -gap(t));
  TestValidator.predicate(
    `the hands never pass into each other beyond the skin's give (${(deepest * 1000).toFixed(2)} mm)`,
    deepest <= AutoMovieMotionHumanAuditSkin.BUILT,
  );

  // 2.
  const middle: number = gap(performance.duration / 2);
  TestValidator.predicate(
    `at the dig's middle the hands are within 5 mm of touching (${(middle * 1000).toFixed(2)} mm)`,
    Math.abs(middle) <= 0.005,
  );
}
