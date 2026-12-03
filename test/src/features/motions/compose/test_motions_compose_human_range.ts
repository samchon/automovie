import { AutoMovieEngineDefaultHumanoidRom } from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

import { HUMAN_RANGE_LEVEL_NAMES } from "../../../../../packages/motions/src/compose/internal/HUMAN_RANGE_LEVEL_NAMES";
import { prepareHumanRangeDegrees } from "../../../../../packages/motions/src/compose/internal/prepareHumanRangeDegrees";
import { prepareHumanRangeLean } from "../../../../../packages/motions/src/compose/internal/prepareHumanRangeLean";
import { HUMAN_REACH_LEAN_LIMIT } from "../../../../../packages/motions/src/compose/internal/HUMAN_REACH_LEAN_LIMIT";
import { nclose } from "../../internal/nclose";
import { throwsError } from "../../internal/throwsError";

/** Rounding of one product, degrees. */
const ROUNDING: number = 1e-12;

/**
 * `AutoMovieMotionHumanRange` turns an amount into degrees: a level is a share
 * of the way from rest to the named motion's limit in
 * `AutoMovieEngineDefaultHumanoidRom` (flexion its `flexion.max`, extension its
 * `flexion.min`, and so on), signed as the clinical angle; a level may be
 * scaled within [0.5, 1.5] and no further than the whole range; explicit
 * degrees are a sourced magnitude signed by the motion and no larger than the
 * limit; a lean is a share of the reach's lean limit, a shift a share of the
 * stature.
 *
 * Scenarios:
 *
 * 1. The levels' shares, and a light level scaled by 1.2 at 0.3.
 * 2. A scale of 2, and a full level scaled by 1.2 past the whole range, are
 *    refused.
 * 3. A light neck flexion is 0.25 of its flexion limit; a half extension is half
 *    the negative minimum; ten explicit degrees of extension are −10.
 * 4. Explicit degrees past the limit, or with no source, and a motion the joint
 *    has no range in, are refused.
 * 5. A half lean is half the lean limit.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names level shares, scaled and explicit signed degrees, invalid scale or range, and the lean limit.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the range operations with each declared level, two motion directions, explicit degrees, named lean and malformed values.
 * @evidence contracts/development/testing.md#independent-expectations The level table is checked against five literal shares. The neck limits supply expected signed degrees by multiplication. An explicit ten-degree extension gives -10, and half lean takes half its supplied range.
 */
export function test_motions_compose_human_range(): void {
  const lean = prepareHumanRangeLean();
  const share = (amount: Parameters<typeof lean>[0]): number =>
    lean(amount) / HUMAN_REACH_LEAN_LIMIT;
  // 1. Shares.
  TestValidator.equals(
    "the level shares",
    HUMAN_RANGE_LEVEL_NAMES.map(
      (l: (typeof HUMAN_RANGE_LEVEL_NAMES)[number]): number =>
        share(l),
    ),
    [0.1, 0.25, 0.5, 0.75, 0.9],
  );
  TestValidator.predicate(
    "a scaled level",
    nclose(
      share({ level: "light", scale: 1.2 }),
      0.3,
      ROUNDING,
    ),
  );

  // 2. Scale refusals.
  TestValidator.predicate(
    "a scale out of bounds or past the range is refused",
    throwsError(
      (): unknown =>
        share({ level: "light", scale: 2 }),
      "use the level half",
    ) &&
      throwsError((): unknown =>
        share({ level: "full", scale: 1.2 }),
      ),
  );

  // 3. Degrees.
  const neck: { min: number; max: number } =
    AutoMovieEngineDefaultHumanoidRom.neck!.flexion!;
  TestValidator.predicate(
    "degrees from the joint's own range",
    nclose(
      prepareHumanRangeDegrees("neck", "flexion")("light"),
      0.25 * neck.max,
      ROUNDING,
    ) &&
      nclose(
        prepareHumanRangeDegrees("neck", "extension")("half"),
        0.5 * neck.min,
        ROUNDING,
      ) &&
      prepareHumanRangeDegrees("neck", "extension")({
        degrees: 10,
        source: "a cue",
      }) === -10,
  );

  // 4. Refusals.
  TestValidator.predicate(
    "explicit degrees past the limit or unsourced, and a missing range, are refused",
    throwsError((): unknown =>
      prepareHumanRangeDegrees("neck", "flexion")({
        degrees: 500,
        source: "a cue",
      }),
    ) &&
      throwsError(
        (): unknown =>
          prepareHumanRangeDegrees("neck", "flexion")({
            degrees: 5,
            source: " ",
          }),
        "state their source",
      ) &&
      throwsError(
        (): unknown =>
          prepareHumanRangeDegrees("leftLowerLeg", "abduction")("light"),
        "has no range",
      ),
  );

  TestValidator.predicate(
    "named and saved amounts keep the joint's sign and the level share",
    nclose(
      share({ type: "level", level: "half" }),
      0.5,
      ROUNDING,
    ) &&
      nclose(
        share({
          type: "scaled",
          level: "light",
          scale: 1.2,
        }),
        0.3,
        ROUNDING,
      ) &&
      prepareHumanRangeDegrees("neck", "extension")({
        type: "explicit",
        degrees: 10,
        source: "score",
      }) === -10,
  );

  // 5. Lean.
  TestValidator.predicate(
    "a lean",
    nclose(
      lean("half"),
      0.5 * HUMAN_REACH_LEAN_LIMIT,
      ROUNDING,
    ),
  );
}
