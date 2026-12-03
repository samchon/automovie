import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";

/**
 * A stand holds for its authored seconds, and refuses a hold that is not
 * positive on its `hold` parameter.
 *
 * Scenarios, a performer at the origin facing +Z on an m-average body:
 *
 * 1. A stand of 1.2 s plays one `stand` segment 1.2 s long.
 * 2. A stand of 0 s is refused as a `parameter` on `hold`.
 */
export async function test_motions_actions_stand_take(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const take = (hold: number): AutoMovieMotionHumanPerformance =>
    new AutoMovieMotionHumanPerformance({
      seed: "stand-take",
      performers: [
        {
          subject: "a",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "stand",
        template: AutoMovieMotionHumanEveryday.stand,
        params: { hold },
      }).node,
    });

  const held: readonly IAutoMovieMotionHumanSegment[] = take(1.2).segments("a");
  TestValidator.equals(
    "stand segment",
    held.map((segment: IAutoMovieMotionHumanSegment) => [
      segment.name,
      Math.round((segment.end - segment.entryTime) * 1e6) / 1e6,
    ]),
    [["stand", 1.2]],
  );

  let refused: AutoMovieMotionHumanRefusal | undefined;
  try {
    take(0).segments("a");
  } catch (error) {
    if (error instanceof AutoMovieMotionHumanRefusal) refused = error;
    else throw error;
  }
  TestValidator.equals(
    "zero hold refused",
    refused === undefined ? undefined : [refused.kind, refused.axis],
    ["parameter", "hold"],
  );
}
