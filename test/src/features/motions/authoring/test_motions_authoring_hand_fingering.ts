import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { HumanFingering } from "../../../../../packages/motions/src/posture/internal/HumanFingering";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * `AutoMovieMotionHumanHand.fingering` chooses the least-difficulty fingering
 * of Parncutt et al. (1997) for a piano line.
 *
 * Scenarios:
 *
 * 1. The span rules reproduce the paper's Table 2, cell for cell, on a sample
 *    of its finger pairs and intervals, and leave an interval past MaxPrac
 *    unplayable.
 * 2. The right hand's ascending C major scale from C4 is fingered
 *    1-2-3-1-2-3-4-5, the standard fingering the model is built to predict.
 * 3. The left hand on a line mirrored about D4 (the keyboard's axis of
 *    symmetry, which keeps each key's colour) takes the right hand's
 *    fingers.
 * 4. A single white note takes the thumb, the smallest finger of equal
 *    difficulty, and the same call twice gives the same fingering.
 * 5. A note with no pitch refuses on its `pitch`; a 30-semitone leap refuses
 *    on `notes` at its first note.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the table identity, the scale, the mirror, the single note, determinism and both refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public owner and the solver's span rules on stated pitches.
 * @evidence contracts/development/testing.md#independent-expectations Table 2's cells are the paper's printed sums of the Stretch, Small-Span and Large-Span rules; the C major scale's 1-2-3-1-2-3-4-5 is the textbook right-hand fingering; the keyboard's black and white pattern is symmetric about D, so a mirrored line is the same line for the other hand.
 */
export async function test_motions_authoring_hand_fingering(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  // Table 2: [first finger, second finger, interval, printed difficulty].
  const cells: readonly (readonly [number, number, number, number])[] = [
    [1, 2, -5, 10],
    [1, 2, 1, 0],
    [1, 2, 9, 6],
    [1, 3, -4, 11],
    [1, 3, 1, 2],
    [1, 4, -3, 12],
    [1, 5, 15, 9],
    [1, 5, 1, 6],
    [2, 3, 3, 2],
    [2, 4, 7, 10],
    [2, 4, 1, 4],
    [2, 5, 2, 6],
    [2, 5, 10, 12],
    [3, 4, 4, 8],
    [3, 5, 7, 10],
    [4, 5, 5, 10],
  ];
  for (const [f, g, interval, points] of cells)
    TestValidator.equals(
      `Table 2: ${f}-${g} over ${interval} semitones`,
      HumanFingering.spans(f, g, interval),
      points,
    );
  TestValidator.predicate(
    "an interval past MaxPrac is unplayable",
    HumanFingering.spans(1, 2, 11) === Infinity &&
      HumanFingering.spans(3, 4, 5) === Infinity,
  );

  function fingers(
    side: "left" | "right",
    pitches: readonly number[],
  ): number[] {
    return AutoMovieMotionHumanHand.fingering(context, {
      side,
      notes: pitches.map(
        (pitch: number, i: number): IAutoMovieMotionHumanHand.INote => ({
          target: { type: "world", transform: IDENTITY },
          seconds: i * 0.25,
          pitch,
        }),
      ),
    }).map(
      (a: IAutoMovieMotionHumanHand.IAssignment): number =>
        TIPS.indexOf(a.digit) + 1,
    );
  }
  const scale: readonly number[] = [60, 62, 64, 65, 67, 69, 71, 72];
  TestValidator.equals(
    "the right hand's C major scale",
    fingers("right", scale),
    [1, 2, 3, 1, 2, 3, 4, 5],
  );
  const line: readonly number[] = [60, 64, 62, 67, 65, 69, 70, 72, 67];
  TestValidator.equals(
    "the left hand on the mirrored line takes the right hand's fingers",
    fingers(
      "left",
      line.map((p: number): number => 2 * 62 - p),
    ),
    fingers("right", line),
  );
  TestValidator.equals("a single white note takes the thumb", fingers("right", [60]), [1]);
  TestValidator.equals(
    "the fingering is deterministic",
    fingers("right", line),
    fingers("right", line),
  );

  TestValidator.predicate(
    "a note with no pitch refuses on its pitch",
    refuses(
      (): unknown =>
        AutoMovieMotionHumanHand.fingering(context, {
          side: "right",
          notes: [
            { target: { type: "world", transform: IDENTITY }, seconds: 0, pitch: 60 },
            { target: { type: "world", transform: IDENTITY }, seconds: 0.25 },
          ],
        }),
      "notes[1].pitch",
    ),
  );
  TestValidator.predicate(
    "a 30-semitone leap refuses on the notes",
    refuses((): unknown => fingers("right", [60, 62, 92]), "notes"),
  );
}

function refuses(run: () => unknown, axis: string): boolean {
  try {
    run();
    return false;
  } catch (error: unknown) {
    return (
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "parameter" &&
      error.axis === axis
    );
  }
}

const TIPS: readonly IAutoMovieMotionHumanHand.DigitSurface[] = [
  "thumbTip",
  "indexTip",
  "middleTip",
  "ringTip",
  "littleTip",
];

const IDENTITY: {
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number; w: number };
} = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
