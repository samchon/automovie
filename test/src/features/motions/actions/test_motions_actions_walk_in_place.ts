import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";

/**
 * A walk to where the feet already stand, to the film's site bound, turns in
 * place to its facing the short way.
 *
 * Scenarios:
 *
 * 1. Turned to 90 degrees where it stands and then asked to the same point
 *    facing 180, a trained performer's heading rises from 90 to 180 and never
 *    leaves them by more than 10 degrees: the feet closed up a few millimetres
 *    off the point, which is no way to set off along.
 * 2. Its feet's middle stays within the site bound of where it stood.
 */
export async function test_motions_actions_walk_in_place(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const to = { x: 0, y: 0, z: 0.65 };
  const performance: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "walk in place",
      performers: [
        {
          subject: "w0",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      composition: AutoMovieMotionHumanChain.subject("w0")
        .walk({ to })
        .walk({ to, face: 90 }, "quarter")
        .walk({ to, face: 180 }, "reverse").node,
    });
  const reverse = performance
    .segments("w0")
    .find((segment) => segment.id === "reverse")!;
  let least: number = Infinity;
  let most: number = -Infinity;
  for (let k: number = 0; k <= 100; ++k) {
    const yaw: number = performance.posture(
      "w0",
      reverse.start + (reverse.plan.duration * k) / 100,
    ).yaw;
    least = Math.min(least, yaw);
    most = Math.max(most, yaw);
  }
  TestValidator.predicate(
    `the heading goes from 90 to 180 the short way (${least} to ${most})`,
    least >= 80 && most <= 190 && most >= 179.999,
  );
  const middle = (seconds: number): { x: number; z: number } => {
    const bones = performance.bones("w0", seconds);
    const left = bones.get("leftFoot")!.worldPosition;
    const right = bones.get("rightFoot")!.worldPosition;
    return { x: (left.x + right.x) / 2, z: (left.z + right.z) / 2 };
  };
  const stood = middle(reverse.start);
  const ended = middle(performance.duration);
  const off: number = Math.hypot(ended.x - stood.x, ended.z - stood.z);
  TestValidator.predicate(
    `the feet's middle stays where it stood (${off} m)`,
    off <= AutoMovieEngineFilmTolerance.SITE,
  );
}
