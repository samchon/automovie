import type { IAutoMovieMotionClock } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { HumanPrecisionSport } from "../../../../../packages/motions/src/lexicon/internal/HumanPrecisionSport";
import { PRECISION_STROKE_FORMS } from "../../../../../packages/motions/src/lexicon/internal/PRECISION_STROKE_FORMS";
import { PrecisionStrokeForms } from "../../../../../packages/motions/src/lexicon/internal/PrecisionStrokeForms";
import { nclose } from "../../internal/nclose";

/**
 * The `createPrecisionSportStroke` law's phrase (`PrecisionStrokeForms.clock`):
 * the backswing and the forward swing split the time to contact by the row's
 * tempo, then the follow-through and the return take 0.36 and 0.5 of it.
 *
 * Scenarios:
 *
 * 1. A stroke at the default tempo contacting 1.5 s after its start is ready at
 *    0.96 s, contacts at 1.5 s (`stroke`), follows through to 2.04 s and
 *    returns by 2.79 s.
 * 2. The golf drive swings back three times as long as it swings down, 0.6975 s
 *    and 0.2325 s of its 0.93 s (Tour Tempo's 21 and 7 frames at 30 fps); the
 *    putt twice as long, 0.6 s and 0.3 s of its 0.9 s.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the default phrase shares and the two golf tempos with their sources.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the phrase clock on a virtual stroke and on the registered golf rows' own forms.
 * @evidence contracts/development/testing.md#independent-expectations Ready, contact and end follow from the declared shares; the golf instants from the 3:1 and 2:1 ratios applied to each row's time to contact.
 */
export function test_motions_lexicon_precision_sport_stroke(): void {
  // 1. The default phrase.
  const clock: IAutoMovieMotionClock = PrecisionStrokeForms.clock(1.5);
  TestValidator.predicate(
    "the stroke's phrase",
    nclose(clock.at("ready"), 0.96, 1e-12) &&
      nclose(clock.at("stroke"), 1.5, 1e-12) &&
      nclose(clock.at("strokeEnd"), 2.04, 1e-12) &&
      nclose(clock.duration, 2.79, 1e-12),
  );

  // 2. The golf tempos, read from the registered rows.
  TestValidator.predicate(
    "the golf rows are registered",
    HumanPrecisionSport.golfDrive.name === "golfDrive" &&
      HumanPrecisionSport.golfPutt.name === "golfPutt",
  );
  for (const [row, back, down] of [
    ["golfDrive", 0.6975, 0.2325],
    ["golfPutt", 0.6, 0.3],
  ] as const) {
    const form: PrecisionStrokeForms.IForm = PRECISION_STROKE_FORMS[row]!;
    const swing: IAutoMovieMotionClock = PrecisionStrokeForms.clock(
      form.impact,
      form.tempo,
    );
    TestValidator.predicate(
      `the ${row} swings back ${back} s and through ${down} s`,
      nclose(swing.at("ready"), back, 1e-12) &&
        nclose(swing.at("stroke") - swing.at("ready"), down, 1e-12),
    );
  }
}
