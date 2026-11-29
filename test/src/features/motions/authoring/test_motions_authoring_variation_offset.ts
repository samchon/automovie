import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanVariation } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanVariation";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/** The seeds the offset is read over. */
const SEEDS: readonly string[] = Array.from(
  { length: 400 },
  (_: unknown, i: number): string => `seed-${i}`,
);

/**
 * A seeded offset is a truncated normal per component, its spread shrunk to
 * fit its bound: never beyond the bound, the deviation's spread where the
 * bound is wide, the same for the same seed, and none at no deviation.
 *
 * Scenarios, an endpoint offset of 2 cm deviation:
 *
 * 1. In 2 dimensions with a 1 cm bound, every offset over 400 seeds has 2
 *    components and a size within 1 cm, and the report entry carries that
 *    size.
 * 2. In 1 dimension with a wide bound, the offsets' standard deviation over
 *    400 seeds lies within 25 % of 2 cm (a normal truncated at two spreads
 *    keeps about 88 % of its deviation).
 * 3. The same seed gives the same offset; a deviation of 0 gives zeros.
 * 4. A negative deviation is refused on `deviation`, a negative bound on
 *    `bound`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the bound, the spread, determinism, the zero case and the refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Draws offsets through performers' contexts over seeds and reads their sizes and spread.
 * @evidence contracts/development/testing.md#independent-expectations The bound is the input; the truncated normal's retained deviation is its known share near 0.88.
 */
export async function test_motions_authoring_variation_offset(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context = (seed: string): IAutoMovieMotionHumanActionContext =>
    motionActionContext(body, {}, { seed });
  const draw = (
    seed: string,
    props: Partial<IAutoMovieMotionHumanVariation.IOffset>,
  ): IAutoMovieMotionHumanVariation.IOffsetted =>
    AutoMovieMotionHumanVariation.offset(context(seed), {
      key: "reach.endpoint",
      deviation: 0.02,
      bound: 0.01,
      dimensions: 2,
      ...props,
    });

  TestValidator.predicate(
    "every offset fits its bound and reports its size",
    SEEDS.every((seed: string): boolean => {
      const drawn = draw(seed, {});
      const size: number = Math.hypot(...drawn.offset);
      return (
        drawn.offset.length === 2 &&
        size <= 0.01 + 1e-12 &&
        Math.abs(drawn.use.value - size) < 1e-12
      );
    }),
  );

  const values: number[] = SEEDS.map(
    (seed: string): number =>
      draw(seed, { dimensions: 1, bound: 1 }).offset[0]!,
  );
  const mean: number = values.reduce((s: number, v: number) => s + v, 0) / values.length;
  const deviation: number = Math.sqrt(
    values.reduce((s: number, v: number) => s + (v - mean) ** 2, 0) /
      values.length,
  );
  TestValidator.predicate(
    "a wide bound keeps the deviation's spread",
    Math.abs(deviation / 0.02 - 0.88) < 0.25,
  );

  TestValidator.predicate(
    "the same seed repeats; no deviation gives zeros",
    JSON.stringify(draw("x", {}).offset) === JSON.stringify(draw("x", {}).offset) &&
      draw("x", { deviation: 0 }).offset.every((c: number): boolean => c === 0),
  );

  const refused = (run: () => unknown): string | undefined => {
    try {
      run();
    } catch (error: unknown) {
      if (error instanceof AutoMovieMotionHumanRefusal)
        return (error as IAutoMovieMotionHumanRefusal).axis;
      throw error;
    }
    return undefined;
  };
  TestValidator.equals(
    "negative deviations and bounds are refused",
    [
      refused(() => draw("a", { deviation: -1 })),
      refused(() => draw("a", { bound: -1 })),
    ],
    ["deviation", "bound"],
  );
}
