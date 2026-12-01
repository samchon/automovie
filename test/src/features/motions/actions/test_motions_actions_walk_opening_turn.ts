import type {
  IAutoMovieMotionHumanAuditTangle,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanAuditTangle } from "../../../../../packages/motions/src/audit/internal/AutoMovieMotionHumanAuditTangle";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";

/**
 * A walk that sets off behind where the body faces turns about over its
 * opening steps, each turning foot stepping round the standing one, so the
 * feet never pass into each other.
 *
 * Scenarios:
 *
 * 1. Setting off a half turn from its facing, no foot of a stock walk passes
 *    into the other over its opening steps, read as the tangle audit reads one
 *    body.
 */
export async function test_motions_actions_walk_opening_turn(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const performance: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "walk",
      performers: [
        {
          subject: "w0",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      composition: AutoMovieMotionHumanChain.subject("w0").walk({
        to: { x: 0, y: 0, z: -3 },
      }).node,
    });
  const segment = performance.segments("w0")[0]!;
  // The opening: until each foot has landed once.
  const landed: number[] = ["leftHeelStrike1", "rightHeelStrike1"].map(
    (name: string): number => {
      const event = segment.plan.events.find((e) => e.name === name)!;
      return segment.start + event.share * segment.plan.duration;
    },
  );
  const until: number = Math.max(...landed) + 0.1;
  let deepest: IAutoMovieMotionHumanAuditTangle.IPair | undefined;
  let at: number = 0;
  for (let t: number = segment.start; t <= until + 1e-9; t += 1 / 48)
    for (const pair of AutoMovieMotionHumanAuditTangle.pose(
      body,
      performance.bones("w0", t),
    ))
      if (
        FEET.test(pair.a) &&
        FEET.test(pair.b) &&
        (deepest === undefined || pair.depth > deepest.depth)
      ) {
        deepest = pair;
        at = t;
      }
  TestValidator.predicate(
    `the feet stay apart through the opening turn${deepest === undefined ? "" : ` (${deepest.a} in ${deepest.b} ${(deepest.depth * 1000).toFixed(1)} mm at ${at.toFixed(3)} s)`}`,
    deepest === undefined,
  );
}

/* A foot's segments. */
const FEET: RegExp = /Foot|Toes/;
