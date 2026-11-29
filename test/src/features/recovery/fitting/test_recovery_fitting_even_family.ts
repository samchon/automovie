import { AutoMovieEngineNaturalSpline } from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

import { FamilyConicFit } from "../../../reference-conics/FamilyConicFit";
import { FamilyConicSection } from "../../../reference-conics/FamilyConicSection";
import { nclose } from "../../internal/nclose";

/**
 * A family that crosses its own plane of symmetry along its course (the face's
 * lips, from one mouth corner to the other) is fitted on the stations of one
 * half, from the median on, and stored whole by reflection
 * (`FamilyConicFit.fit` with `even`, read by `FamilyConicFit.mirror`). The
 * stored family must be the one fitted: a half fitted with the natural spline's
 * free end at the median and then reflected would store a family whose fields
 * have a kink there and which no longer reads the rows the fit reported.
 *
 * Fixture: a made spindle whose section at station `s` is the ellipse of
 * semi-axes `12 + 4 cos(pi s / 24)` and `8 + 2 cos(pi s / 24)` mm, even in `s`,
 * read at 72 points on stations 0 to 20 mm and fitted on knots 0, 5, 10, 15 and
 * 20 mm on the four-conic limb layout. An ellipse is a conic, so the misfit is
 * the fields' only.
 *
 * Scenarios:
 *
 * 1. The fit is admitted, and its knots are the half's.
 * 2. Every field of the stored family has zero slope at the median: the odd
 *    derivative a reflection across it must cancel.
 * 3. The stored family reads every row with the very misfit the fit reported for
 *    it, within 1e-6 mm.
 * 4. It reads the rows reflected to negative stations with the same misfit, within
 *    1e-9 mm.
 *
 * @evidence contracts/development/testing.md#behavioral-verification `FamilyConicFit.fit` and `mirror` are called directly on in-memory rows of a made spindle, the smallest fixture on which a half-fit and its reflection can disagree.
 * @evidence contracts/development/testing.md#independent-expectations Evenness and the identity of the stored and the fitted family follow from the reflection's definition, not from a fitted number; a free end at the median fails scenario 3 by the spline's own end condition.
 * @evidence contracts/development/common.md#meaningful-documentation The comment states the contract, the fixture and each scenario's expectation.
 */
export function test_recovery_fitting_even_family(): void {
  const rows: FamilyConicFit.IRow[] = Array.from(
    { length: 21 },
    (_: unknown, s: number): FamilyConicFit.IRow => {
      const a: number = 12 + 4 * Math.cos((Math.PI * s) / 24);
      const b: number = 8 + 2 * Math.cos((Math.PI * s) / 24);
      return {
        s,
        heldout: false,
        points: Array.from(
          { length: 72 },
          (__: unknown, k: number): FamilyConicSection.P => [
            a * Math.cos((2 * Math.PI * k) / 72),
            b * Math.sin((2 * Math.PI * k) / 72),
          ],
        ),
      };
    },
  );
  const layout: FamilyConicSection.ILayout = FamilyConicSection.limb(0);
  const result: FamilyConicFit.IResult = FamilyConicFit.fit(
    rows,
    [0, 5, 10, 15, 20],
    layout,
    2,
    undefined,
    undefined,
    true,
    true,
  );

  // 1.
  TestValidator.equals("admitted", result.fault, null);
  TestValidator.equals("half knots", result.knots, [0, 5, 10, 15, 20]);

  // 2.
  const whole: { knots: number[]; values: number[][] } = FamilyConicFit.mirror(
    result.knots,
    result.values,
  );
  TestValidator.predicate(
    "no slope at the median",
    whole.values.every((field: number[]): boolean =>
      nclose(
        AutoMovieEngineNaturalSpline.derivative(
          AutoMovieEngineNaturalSpline.create(whole.knots, field),
          0,
        )[0],
        0,
        1e-9,
      ),
    ),
  );

  // 3.
  const stored: FamilyConicFit.IMisfit[] = FamilyConicFit.misfit(
    rows,
    whole.knots,
    layout,
    whole.values,
  );
  TestValidator.predicate(
    "stored family reads the fitted misfit",
    stored.every(
      (row: FamilyConicFit.IMisfit, i: number): boolean =>
        row.fault === null &&
        nclose(row.skin.max, result.rows[i]!.maximumMm, 1e-6),
    ),
  );

  // 4.
  const reflected: FamilyConicFit.IMisfit[] = FamilyConicFit.misfit(
    rows.map(
      (row: FamilyConicFit.IRow): FamilyConicFit.IRow => ({
        ...row,
        s: -row.s,
      }),
    ),
    whole.knots,
    layout,
    whole.values,
  );
  TestValidator.predicate(
    "reflected rows read alike",
    reflected.every(
      (row: FamilyConicFit.IMisfit, i: number): boolean =>
        row.fault === null && nclose(row.skin.max, stored[i]!.skin.max, 1e-9),
    ),
  );
}
