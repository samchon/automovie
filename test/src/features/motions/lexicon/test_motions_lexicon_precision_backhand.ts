import type { IAutoMovieVector3 } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { HUMAN_LEXICON_FAMILIES } from "../../../../../packages/motions/src/lexicon/internal/HUMAN_LEXICON_FAMILIES";
import { PRECISION_STROKE_FORMS } from "../../../../../packages/motions/src/lexicon/internal/PRECISION_STROKE_FORMS";
import { PrecisionStrokeForms } from "../../../../../packages/motions/src/lexicon/internal/PrecisionStrokeForms";
import { vclose } from "../../internal/vclose";

/**
 * A backhand precision stroke mirrors the forehand's geometry: the other
 * shoulder leads, so the implement reaches and the trunk turns the mirrored
 * way. The sport-swing family plays every precision stroke and no sword cut
 * under a sport name.
 *
 * Scenarios:
 *
 * 1. The handedness sign is +1 for a right forehand, -1 for a left one, and turned
 *    over for a backhand.
 * 2. A right-handed one-handed backhand's working direction equals a left-handed
 *    one-handed forehand's of the same angles, and a two-handed backhand's
 *    equals the left-handed two-handed stroke's.
 * 3. The tennis backhand, two-handed backhand, volley and smash, and the baseball
 *    checked swing and bunt, are precision rows of the sport-swing family
 *    beside the forehand, the golf drive and putt and the volleyball spike. Nine
 *    rows that were sword cuts under sport names are gone; the bunt, putt and
 *    spike rows stay only for the scenes that still call them.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the mirror, the four tennis rows and the retired sword-cut rows.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the stroke family's handedness and working axis, and the shipped lexicon family's rows.
 * @evidence contracts/development/testing.md#independent-expectations A backhand is the forehand with the other shoulder leading, so its axis is the opposite hand's forehand axis; the family's rows are the names the family's parameters declare.
 */
export function test_motions_lexicon_precision_backhand(): void {
  const backhand: PrecisionStrokeForms.IForm =
    PRECISION_STROKE_FORMS.tennisBackhand!;
  const twoHanded: PrecisionStrokeForms.IForm =
    PRECISION_STROKE_FORMS.tennisTwoHandBackhand!;
  const forehandOf = (
    form: PrecisionStrokeForms.IForm,
  ): PrecisionStrokeForms.IForm => {
    const { backhand: _, ...rest } = form;
    return rest;
  };

  // 1. The handedness sign.
  TestValidator.predicate(
    "the handedness sign turns over for a backhand",
    PrecisionStrokeForms.handed(forehandOf(backhand), "right") === 1 &&
      PrecisionStrokeForms.handed(forehandOf(backhand), "left") === -1 &&
      PrecisionStrokeForms.handed(backhand, "right") === -1 &&
      PrecisionStrokeForms.handed(backhand, "left") === 1,
  );

  // 2. The working axis mirrors.
  const direction: IAutoMovieVector3 = { x: 0.6, y: 0, z: 0.8 };
  TestValidator.predicate(
    "a right backhand's axis is a left forehand's",
    vclose(
      PrecisionStrokeForms.axis(backhand, "right", direction),
      PrecisionStrokeForms.axis(forehandOf(backhand), "left", direction),
      1e-12,
    ) &&
      vclose(
        PrecisionStrokeForms.axis(twoHanded, "right", direction),
        PrecisionStrokeForms.axis(forehandOf(twoHanded), "left", direction),
        1e-12,
      ),
  );

  // 3. The family's rows.
  const family: Readonly<Record<string, unknown>> =
    HUMAN_LEXICON_FAMILIES.sportSwing;
  const present: readonly string[] = [
    "tennisBackhand",
    "tennisTwoHandBackhand",
    "tennisVolley",
    "tennisSmash",
    "tennisForehandReturn",
    "golfDrive",
    "golfPutt",
    "volleyballSpike",
    "baseballCheckSwing",
    "baseballBunt",
    // Kept only for the scenes that still call them.
    "bunt",
    "putt",
    "spike",
  ];
  const retired: readonly string[] = [
    "batSwing",
    "checkSwing",
    "forehand",
    "backhandDrive",
    "twoHandBackhand",
    "topspin",
    "overheadSmash",
    "volley",
    "golfSwing",
  ];
  TestValidator.predicate(
    "the sport-swing family plays the precision strokes, keeps three rows for their scenes and retires the other sword cuts",
    present.every((name: string): boolean => family[name] !== undefined) &&
      retired.every((name: string): boolean => family[name] === undefined),
  );
}
