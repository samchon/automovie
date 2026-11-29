import { AutoMovieEngineLoftChain } from "@automovie/engine";
import { AutoMovieHumanConicLoft } from "@automovie/human";
import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieViewLoft,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { FamilyConicSection } from "../../reference-conics/FamilyConicSection";

/**
 * A groove of a section layout cannot end between two stations, so a family
 * whose line ends where the family does (the face's lips, whose lips' line ends
 * at each mouth corner) closes with the groove still in its section:
 * `AutoMovieHumanConicLoft` caps the family in a tip
 * (`IAutoMovieHumanConicLoft.ITip`), and the cap must shrink the whole last
 * section, the groove with it, to the pole, so that no remainder of the line is
 * drawn past the corner and nothing in the cap refuses the groove.
 *
 * Fixture: a straight course along +Z, its chart's u along +X; one section on
 * the limb layout of median depth 1 with a groove after its first u extreme
 * (`FamilyConicSection.inflected(1, [0])`), seeded from an ellipse of semi-axes
 * 12 and 8 mm with a groove 1.2 mm deep at 0.4 rad, held at knots 0, 20 and 30
 * mm, and a tip at 36 mm from the section at 30 mm (`from`).
 *
 * Scenarios:
 *
 * 1. The seeded section is an admitted chain, and the family is realized with no
 *    diagnostic.
 * 2. At 31, 33 and 35 mm the radius at every one of 72 phases, the groove's floor
 *    among them, is the radius there at `from` times one scale for the station,
 *    within 1e-6 mm: the section is its last one scaled about the course. The
 *    scale falls from 1 at `from` toward 0 at the tip. A cap gathering about a
 *    chart point off the course (`ITip.centre` of [3, 0]) fails this.
 *
 * @evidence contracts/development/testing.md#behavioral-verification `AutoMovieHumanConicLoft.create` realizes a made family with a groove and a tip directly; the smallest family whose end carries a feature line.
 * @evidence contracts/development/testing.md#independent-expectations The cap's homothety about the course is `ITip`'s stated law (`x g` for a cap centred on the course), not a reading of the result.
 * @evidence contracts/development/common.md#meaningful-documentation The comment states the contract, the fixture and each scenario's expectation.
 */
export function test_human_conic_groove_tip(): void {
  const layout: FamilyConicSection.ILayout = FamilyConicSection.inflected(
    1,
    [0],
  );
  const points: FamilyConicSection.P[] = Array.from(
    { length: 360 },
    (_: unknown, k: number): FamilyConicSection.P => {
      const phi: number = (2 * Math.PI * k) / 360;
      const r: number =
        1 / Math.hypot(Math.cos(phi) / 12, Math.sin(phi) / 8) -
        1.2 * Math.exp(-(((phi - 0.4) / 0.08) ** 2));
      return [r * Math.cos(phi), r * Math.sin(phi)];
    },
  );
  const values: number[] = FamilyConicSection.seed(points, layout);
  const family: IAutoMovieHumanConicLoft.IFamily = {
    name: "made.groove",
    centres: [
      [0, 0, 0],
      [0, 0, 40],
    ],
    halves: [],
    up: [1, 0, 0],
    layout,
    knots: [0, 20, 30],
    values: values.map((x: number): number[] => [x, x, x]),
    tips: [null, { from: 30, tip: 36 }],
  };
  const stations: number[] = Array.from(
    { length: 73 },
    (_: unknown, k: number): number => k / 2,
  );
  const loft: IAutoMovieViewLoft.IResult = AutoMovieHumanConicLoft.create(
    family,
    stations,
  );

  // 1.
  TestValidator.equals(
    "seeded chain",
    FamilyConicSection.chain(values, layout).fault,
    null,
  );
  TestValidator.equals("no diagnostic", loft.diagnostics, []);
  if (loft.chain === null) throw new Error("the family was not realized");
  const chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> = loft.chain;

  // The section's point at a station and chart phase, measured from the course point there.
  function at(s: number, t: number): [number, number] {
    const p: number[] = AutoMovieEngineLoftChain.point(chain, s, t) as number[];
    return [p[0]!, p[1]!];
  }
  const phases: number[] = Array.from(
    { length: 72 },
    (_: unknown, k: number): number => (2 * Math.PI * k) / 72,
  );
  const last: [number, number][] = phases.map((t: number): [number, number] =>
    at(30, t),
  );

  // 2.
  const scales: number[] = [31, 33, 35].map((s: number): number => {
    const g: number = Math.hypot(...at(s, 0)) / Math.hypot(...last[0]!);
    const one: boolean = phases.every(
      (t: number, k: number): boolean =>
        Math.abs(Math.hypot(...at(s, t)) - g * Math.hypot(...last[k]!)) <= 1e-6,
    );
    return one ? g : NaN;
  });
  TestValidator.predicate(
    "one scale round each section",
    scales.every(Number.isFinite),
  );
  TestValidator.predicate(
    "scale falls toward the tip",
    scales[0]! < 1 &&
      scales[0]! > scales[1]! &&
      scales[1]! > scales[2]! &&
      scales[2]! > 0,
  );
}
