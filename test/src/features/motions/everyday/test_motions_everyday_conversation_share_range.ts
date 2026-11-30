import type {
  IAutoMovieMotionHumanGaze,
  IAutoMovieMotionTarget,
} from "@automovie/interface";
import { AutoMovieMotionHumanConversation } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/**
 * A narrow attention window includes its active predecessor, clipped by its
 * release or the next target. Simultaneous cues leave the last one active.
 *
 * Scenarios:
 *
 * 1. A window begins inside a face cue and ends in a quiet gap.
 * 2. A window crosses releases, an aversion and two simultaneous cues.
 * 3. A window starts at the simultaneous cues or ends at a new face cue.
 * 4. A final cue with no release supplies the face time after its onset.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify active predecessors, releases, ties, and quiet gaps.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public attention share across a short ordered list of face and point targets.
 * @evidence contracts/development/testing.md#independent-expectations The face seconds are counted directly from the authored start and release instants.
 */
export function test_motions_everyday_conversation_share_range(): void {
  const face: IAutoMovieMotionTarget = {
    kind: "person",
    subject: "a",
    region: "face",
  };
  const away: IAutoMovieMotionTarget = {
    kind: "point",
    at: { x: 0.5, y: 1.6, z: 1 },
    frame: "performer",
  };
  const requests: readonly IAutoMovieMotionHumanGaze.ILayer[] = [
    { target: face, from: 0.5, to: 1.5 },
    { target: away, from: 2 },
    { target: away, from: 3 },
    { target: face, from: 3, to: 3.25 },
    { target: face, from: 4 },
    { target: away, from: 5.5, to: 6 },
    { target: face, from: 10 },
  ];
  for (const [from, to, seconds] of [
    [1, 1.75, 0.5],
    [1, 4.5, 1.25],
    [3, 3.25, 0.25],
    [4.25, 5, 0.75],
    [5.5, 10, 0],
    [11, 12, 1],
  ] as const)
    TestValidator.predicate(
      `face time from ${from} to ${to}`,
      nclose(
        AutoMovieMotionHumanConversation.share({ requests, from, to }),
        seconds / (to - from),
        1e-12,
      ),
    );
}
