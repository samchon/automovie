import type { IAutoMovieMotionHumanBody } from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";

import { assertTakeClean } from "../../internal/assertTakeClean";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";

/**
 * Arms crossed from a stand pass the take verdicts: each hand reaches the
 * other upper arm and its digits close round it, so no digit passes into the
 * arm it rests on beyond the skin's give.
 *
 * Scenarios, a performer at the origin facing +Z standing 0.3 s and then
 * holding both arms crossed for 1.5 s:
 *
 * 1. On an m-average body the take passes the verdicts (the relaxed hand laid on
 *    the arm put its right thumb 12.3 mm into the left upper arm).
 * 2. On an f-small body the take passes the verdicts (13.5 mm before).
 */
export async function test_motions_everyday_rest_crossed_take(): Promise<void> {
  for (const name of ["m-average", "f-small"] as const) {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody(name);
    assertTakeClean(
      `${name} arms crossed`,
      new AutoMovieMotionHumanPerformance({
        seed: "rest-crossed",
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
        composition: AutoMovieMotionHumanChain.subject("a")
          .stand({ hold: 0.3 })
          .rest({ left: "crossed", right: "crossed", hold: 1.5 }).node,
      }),
    );
  }
}
