import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { assertTakeClean } from "../../internal/assertTakeClean";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";

/**
 * Lying down and getting up through the public chain: an m-average performer
 * at the origin facing +Z stands 0.3 s, lies down supine and gets up.
 *
 * Scenarios:
 *
 * 1. `lieDown` and then `getUp` each play as a segment, in that order.
 * 2. The take passes the take verdicts.
 */
export async function test_motions_floor_lie_down_get_up(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const take: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "lie-down-get-up",
      performers: [
        {
          subject: "a",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      composition: AutoMovieMotionHumanChain.subject("a")
        .stand({ hold: 0.3, sway: 0 })
        .registered("lieDown", { kind: "supine" })
        .registered("getUp", {}).node,
    });

  // 1. The order.
  const names: string[] = take
    .segments("a")
    .map((segment: IAutoMovieMotionHumanSegment): string => segment.name)
    .filter((name: string): boolean => name === "lieDown" || name === "getUp");
  TestValidator.equals("lie down, then get up", names, ["lieDown", "getUp"]);

  // 2. The verdicts.
  assertTakeClean("lie down and get up", take);
}
