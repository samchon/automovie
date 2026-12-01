import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanGrapple,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { assertTakeClean } from "../../internal/assertTakeClean";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";

/**
 * A kuzushi through the public chain: an m-average performer at the origin
 * facing +Z stands 0.3 s and breaks a partner's balance with no partner named.
 *
 * Scenarios:
 *
 * 1. The kuzushi plays as a segment.
 * 2. The take passes the take verdicts.
 */
export async function test_motions_grappling_kuzushi_take(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const take: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "kuzushi",
      performers: [
        {
          subject: "a",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      laws: [AutoMovieMotionHumanGrapple.kuzushi as IAutoMovieMotionHumanActionLaw],
      composition: AutoMovieMotionHumanChain.subject("a")
        .stand({ hold: 0.3, sway: 0 })
        .registered("kuzushi", {}).node,
    });

  // 1. The segment.
  TestValidator.predicate(
    "kuzushi plays as a segment",
    take
      .segments("a")
      .some((segment: IAutoMovieMotionHumanSegment): boolean => segment.name === "kuzushi"),
  );

  // 2. The verdicts.
  assertTakeClean("kuzushi", take);
}
