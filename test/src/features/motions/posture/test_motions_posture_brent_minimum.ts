import { TestValidator } from "@nestia/e2e";

import type { IMinimizeHumanBrentMinimum } from "../../../../../packages/motions/src/internal/body-fit/IMinimizeHumanBrentMinimum";
import { prepareMinimizeHumanBrent } from "../../../../../packages/motions/src/internal/body-fit/prepareMinimizeHumanBrent";
import { nclose } from "../../internal/nclose";

/**
 * `prepareMinimizeHumanBrent` prepares Brent's `localmin` (Brent 1973, ch. 5).
 * For a unimodal function of one variable, the result is within three
 * tolerances of the minimum on the interval.
 *
 * Scenarios:
 *
 * 1. The parabola `(x − 0.3)²` on [0, 1] is least at 0.3, value 0.
 * 2. `−sin x` on [0, π] is least at π/2, value −1.
 * 3. A function least at the interval's end returns a point within three
 *    tolerances of that end.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines scalar minimization for an interior vertex, smooth extremum and endpoint optimum.
 * @evidence contracts/development/testing.md#behavioral-verification Minimizes a parabola, negative sine and a function with its optimum at the interval end.
 * @evidence contracts/development/testing.md#independent-expectations Analytic minima are (0.3, 0) and (π/2, −1). The boundary case returns within three configured tolerances.
 */
export function test_motions_posture_brent_minimum(): void {
  const t: number = 1e-6;
  const parabola: IMinimizeHumanBrentMinimum = prepareMinimizeHumanBrent(t)(
    (x: number): number => (x - 0.3) * (x - 0.3),
    0,
    1,
  );
  TestValidator.predicate(
    "the parabola's vertex",
    nclose(parabola.at, 0.3, 3 * t) && parabola.value < 1e-10,
  );
  const sine: IMinimizeHumanBrentMinimum = prepareMinimizeHumanBrent(t)(
    (x: number): number => -Math.sin(x),
    0,
    Math.PI,
  );
  TestValidator.predicate(
    "the sine's crest",
    nclose(sine.at, Math.PI / 2, 3 * t + 1e-7) && nclose(sine.value, -1, 1e-10),
  );
  const edge: IMinimizeHumanBrentMinimum = prepareMinimizeHumanBrent(t)(
    (x: number): number => x,
    0,
    1,
  );
  TestValidator.predicate("the least end", edge.at < 3 * t + 1e-7);
}
