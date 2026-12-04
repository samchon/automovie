import { TestValidator } from "@nestia/e2e";

import { FamilyConicFit } from "../../../reference-conics/FamilyConicFit";
import { FamilyConicSection } from "../../../reference-conics/FamilyConicSection";

/**
 * A groove that is born and dies inside a family's path is a line on its own station domain (`FamilyConicFit.lined`): the plain
 * family carries the whole path, the line's featured family carries the domain's core, and over a taper at each end of the domain
 * the two are blended along every ray by a quintic weight (`FamilyConicFit.blend`). Fitted as one featured family over the whole path,
 * the groove's arcs must turn from concave to convex where the groove is gone, through a straight arc no conic joins, and that family
 * stands 0.87 mm off the plain skin on every station outside the groove.
 *
 * Fixture: a made family on stations 0 to 30 mm, every millimetre, each section a circle of radius 20 mm read at 240 phases with a
 * groove cut into it either side of the front median, between the front's and the side's extremes: a cosine dent 0.9 rad wide whose
 * depth is `4 sin^2(pi (s - 5) / 20)` mm from 5 to 25 mm and nothing elsewhere, its middle moving from 40 degrees at 0 mm to 55 at 30. The
 * plain family is `bilateral(1)` on knots 0, 7.5, 15, 22.5 and 30 mm; the line is `bilateral(0)` with one groove (an inflection, the
 * concave floor and an inflection) on the domain 5 to 25 mm with a 2 mm taper at each end, on knots 7 to 23 mm, 2 mm apart. The single
 * family it replaces is the line's layout over the whole path, on knots 3 mm apart.
 *
 * Scenarios:
 *
 * 1. The blend weight is 0 outside the domain, 1 on its core, a half at the taper's middle, and has no slope at the taper's ends.
 * 2. Both families are admitted.
 * 3. Every section outside the domain, where the skin has no groove, is read within 0.05 mm of its skin.
 * 4. No section on the domain is read more than 0.05 mm worse than the single family reads it: the line's own capacity is the single
 *    family's there, and the blend adds no misfit of its own.
 *
 * @evidence contracts/development/testing.md#behavioral-verification `FamilyConicFit.lined` and `blend` run directly on in-memory rows of a made grooved family, against `FamilyConicFit.fit` of one family on the same rows.
 * @evidence contracts/development/testing.md#independent-expectations The weight's values and flat ends follow from the quintic's definition; outside the groove the skin is a circle, which `bilateral(1)` holds exactly, so its bound is the fit's own tolerance; on the domain the reference is the single family fitted to the same rows.
 * @evidence contracts/development/common.md#meaningful-documentation The comment states the contract, the fixture and each scenario's expectation.
 */
export function test_recovery_fitting_line_domain(): void {
  const rows: FamilyConicFit.IRow[] = Array.from({ length: 31 }, (_: unknown, s: number): FamilyConicFit.IRow => {
    const depth: number = s > 5 && s < 25 ? 4 * Math.sin((Math.PI * (s - 5)) / 20) ** 2 : 0;
    const middle: number = ((40 + (15 * s) / 30) * Math.PI) / 180;
    return {
      s,
      heldout: false,
      points: Array.from({ length: 240 }, (__: unknown, k: number): FamilyConicSection.P => {
        const phi: number = (2 * Math.PI * k) / 240 - Math.PI;
        const off: number = Math.abs(phi) - middle;
        const r: number = 20 - (Math.abs(off) < 0.45 ? (depth * (1 + Math.cos((Math.PI * off) / 0.45))) / 2 : 0);
        return [r * Math.cos(phi), r * Math.sin(phi)];
      }),
    };
  });
  const line: FamilyConicFit.ILine = {
    layout: FamilyConicSection.featured(FamilyConicSection.bilateral(0), [
      {
        after: 0,
        anchors: [
          { kind: "f", feature: "inflection", window: [0.15, 0.55] },
          { kind: "f", feature: "concave", window: [0.3, 0.75] },
          { kind: "f", feature: "inflection", window: [0.5, 0.9] },
        ],
      },
    ]),
    from: 5,
    to: 25,
    taper: 2,
    knots: [7, 9, 11, 13, 15, 17, 19, 21, 23],
  };

  // 1.
  const step: number = 1e-4;
  TestValidator.predicate(
    "the weight: none outside, whole on the core, flat at the taper's ends",
    [0, line.from - 0.1, line.to + 0.1, 30].every((s: number): boolean => FamilyConicFit.blend(line, s) === 0) &&
      [line.from + line.taper, 15, line.to - line.taper].every((s: number): boolean => FamilyConicFit.blend(line, s) === 1) &&
      Math.abs(FamilyConicFit.blend(line, line.from + line.taper / 2) - 0.5) < 1e-12 &&
      [line.from, line.from + line.taper, line.to - line.taper, line.to].every(
        (s: number): boolean => Math.abs(FamilyConicFit.blend(line, s + step) - FamilyConicFit.blend(line, s - step)) < 1e-9,
      ),
  );

  const result: FamilyConicFit.ILined = FamilyConicFit.lined(
    rows,
    [0, 7.5, 15, 22.5, 30],
    FamilyConicSection.bilateral(1),
    line,
  );
  const single: FamilyConicFit.IResult = FamilyConicFit.fit(
    rows,
    [0, 3, 6, 9, 12, 15, 18, 21, 24, 27, 30],
    line.layout,
  );

  // 2.
  TestValidator.equals(
    "both admitted",
    [result.plain.fault, result.line.fault],
    [null, null],
  );

  // 3.
  TestValidator.predicate(
    "outside the groove, the skin",
    result.rows.every(
      (row): boolean => (row.s > line.from && row.s < line.to) || row.maximumMm <= 0.05,
    ),
  );

  // 4.
  TestValidator.predicate(
    "on the groove, no worse than one family",
    result.rows.every(
      (row, i: number): boolean => row.s <= line.from || row.s >= line.to || row.maximumMm <= single.rows[i]!.maximumMm + 0.05,
    ),
  );
}
