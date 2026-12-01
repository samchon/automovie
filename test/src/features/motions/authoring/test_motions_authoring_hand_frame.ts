import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { HumanHand } from "../../../../../packages/motions/src/posture/internal/HumanHand";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { vclose } from "../../internal/vclose";

/**
 * The public hand-frame reader (`AutoMovieMotionHumanHandFrame`) reports the
 * same frame the motion laws reach with and the take audits measure.
 *
 * The stored average man stands for one second; the reader is asked for the
 * palm, the grip and the index tip of each hand at 0 s and 0.6 s.
 *
 * Scenarios:
 *
 * 1. `at` on the performance equals the motion package's own hand frame on the
 *    performance's world bones, point, normal and forward.
 * 2. `ofPose` on the displayed canonical pose equals `at`.
 * 3. `at` for a subject the performance does not perform throws, naming it.
 */
export async function test_motions_authoring_hand_frame(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const film: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "hand-frame",
      performers: [
        {
          subject: "a",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 30,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      composition: AutoMovieMotionHumanChain.subject("a").stand({ hold: 1 })
        .node,
    });
  const sides: readonly AutoMovieHumanSide[] = ["left", "right"];
  const surfaces: readonly IAutoMovieMotionHumanHand.Surface[] = [
    "palm",
    "grip",
    "indexTip",
  ];
  for (const seconds of [0, 0.6])
    for (const side of sides)
      for (const surface of surfaces) {
        const read: IAutoMovieMotionHumanHand.IFrame =
          AutoMovieMotionHumanHandFrame.at(film, "a", side, surface, seconds);
        const own: IAutoMovieMotionHumanHand.IFrame = HumanHand.frame(
          body,
          film.bones("a", seconds),
          side,
          surface,
        );
        TestValidator.predicate(
          `${side} ${surface} at ${seconds} s is the laws' own frame`,
          same(read, own, 1e-12),
        );
        TestValidator.predicate(
          `${side} ${surface} at ${seconds} s reads the same from the pose`,
          same(
            AutoMovieMotionHumanHandFrame.ofPose(
              body,
              film.pose("a", seconds),
              side,
              surface,
            ),
            read,
            1e-9,
          ),
        );
      }
  let refused: unknown = null;
  try {
    AutoMovieMotionHumanHandFrame.at(film, "b", "right", "palm", 0);
  } catch (error) {
    refused = error;
  }
  TestValidator.predicate(
    "an unknown performer is refused by name",
    refused instanceof Error && refused.message.includes('"b"'),
  );
}

function same(
  a: IAutoMovieMotionHumanHand.IFrame,
  b: IAutoMovieMotionHumanHand.IFrame,
  eps: number,
): boolean {
  return (
    vclose(a.point, b.point, eps) &&
    vclose(a.normal, b.normal, eps) &&
    vclose(a.forward, b.forward, eps)
  );
}
