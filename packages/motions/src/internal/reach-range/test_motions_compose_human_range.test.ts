import { AutoMovieEngineDefaultHumanoidRom } from "@automovie/engine";
import { assert } from "../../../../../test/src/support/unit";

import { HUMAN_RANGE_LEVEL_NAMES } from "../seeded-variation/HUMAN_RANGE_LEVEL_NAMES";
import { HUMAN_REACH_LEAN_LIMIT } from "./HUMAN_REACH_LEAN_LIMIT";
import { prepareHumanRangeDegrees } from "./prepareHumanRangeDegrees";
import { prepareHumanRangeLean } from "./prepareHumanRangeLean";
import { nclose } from "../../../../../test/src/features/internal/nclose";
import { throwsError } from "../../../../../test/src/features/internal/throwsError";

export function test_motions_compose_human_range(): void {
  const lean = prepareHumanRangeLean();
  const share = (amount: Parameters<typeof lean>[0]): number =>
    lean(amount) / HUMAN_REACH_LEAN_LIMIT;
  // 1. Shares.
  assert.deepEqual(
    HUMAN_RANGE_LEVEL_NAMES.map((l: (typeof HUMAN_RANGE_LEVEL_NAMES)[number]): number => share(l)),
    [0.1, 0.25, 0.5, 0.75, 0.9],
    "the level shares",
  );
  assert.ok(nclose(share({ level: "light", scale: 1.2 }), 0.3, ROUNDING), "a scaled level");

  // 2. Scale refusals.
  assert.ok(
    throwsError((): unknown => share({ level: "light", scale: 2 }), "use the level half") &&
    throwsError((): unknown => share({ level: "full", scale: 1.2 })),
    "a scale out of bounds or past the range is refused",
  );

  // 3. Degrees.
  const neck: { min: number; max: number } =
    AutoMovieEngineDefaultHumanoidRom.neck!.flexion!;
  assert.ok(
    nclose(prepareHumanRangeDegrees("neck", "flexion")("light"), 0.25 * neck.max, ROUNDING) &&
    nclose(prepareHumanRangeDegrees("neck", "extension")("half"), 0.5 * neck.min, ROUNDING) &&
    prepareHumanRangeDegrees("neck", "extension")({
        degrees: 10,
        source: "a cue",
    }) === -10,
    "degrees from the joint's own range",
  );

  // 4. Refusals.
  assert.ok(
    throwsError((): unknown => prepareHumanRangeDegrees("neck", "flexion")({
    degrees: 500,
    source: "a cue",
})) &&
    throwsError((): unknown => prepareHumanRangeDegrees("neck", "flexion")({
        degrees: 5,
        source: " ",
    }), "state their source") &&
    throwsError((): unknown => prepareHumanRangeDegrees("leftLowerLeg", "abduction")("light"), "has no range"),
    "explicit degrees past the limit or unsourced, and a missing range, are refused",
  );

  assert.ok(
    nclose(share({ type: "level", level: "half" }), 0.5, ROUNDING) &&
    nclose(share({
        type: "scaled",
        level: "light",
        scale: 1.2,
    }), 0.3, ROUNDING) &&
    prepareHumanRangeDegrees("neck", "extension")({
        type: "explicit",
        degrees: 10,
        source: "score",
    }) === -10,
    "named and saved amounts keep the joint's sign and the level share",
  );

  // 5. Lean.
  assert.ok(nclose(lean("half"), 0.5 * HUMAN_REACH_LEAN_LIMIT, ROUNDING), "a lean");
}

/** Rounding of one product, degrees. */
const ROUNDING: number = 1e-12;
