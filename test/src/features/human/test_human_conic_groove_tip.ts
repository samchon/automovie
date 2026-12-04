import { AutoMovieEngineLoftPoint } from "@automovie/engine";
import {
  AutoMovieHumanConicLoft,
  AutoMovieHumanConicSection,
} from "@automovie/human";
import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicSection,
  IAutoMovieViewChain,
  IAutoMovieViewLoft,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * A groove of a section layout cannot end between two stations, so a family
 * whose line ends where the family does (the face's lips, whose lips' line ends
 * at each mouth corner) closes with the groove still in its section:
 * `AutoMovieHumanConicLoft` caps the family in a tip
 * (`IAutoMovieHumanConicLoft.ITip`), and the cap must shrink the whole last
 * section, the groove with it, to the pole, so that no remainder of the line is
 * drawn past the corner and nothing in the cap refuses the groove.
 *
 * Fixture: a straight +Z path with a +X chart u direction. One section has
 * 12 mm and 8 mm extreme radii and a concave run after its first u extreme.
 * The same section is held at 0, 20 and 30 mm and tapers to a tip at 36 mm.
 *
 * Scenarios:
 *
 * 1. The section is admitted with a concave run between convex walls, and the
 *    family is realized with no diagnostic.
 * 2. At 31, 33 and 35 mm the radius at every one of 72 phases, the groove's floor
 *    among them, is the radius there at `from` times one scale for the station,
 *    within 1e-6 mm: the section is its last one scaled about the path. The
 *    scale falls from 1 at `from` toward 0 at the tip. A cap gathering about a
 *    chart point off the path (`ITip.centre` of [3, 0]) fails this.
 *
 * @evidence contracts/development/testing.md#behavioral-verification `AutoMovieHumanConicLoft.create` realizes a made family with a groove and a tip directly; the smallest family whose end carries a feature line.
 * @evidence contracts/development/testing.md#independent-expectations The cap's homothety about the path is `ITip`'s stated law (`x g` for a cap centred on the path), not a reading of the result.
 * @evidence contracts/development/common.md#meaningful-documentation The comment states the contract, the fixture and each scenario's expectation.
 */
export function test_human_conic_groove_tip(): void {
  const layout: IAutoMovieHumanConicSection.ILayout =
    AutoMovieHumanConicSection.inflected(1, [0]);
  const values: number[] = [
    12, 0, // first u extreme
    0.55, 0.65, 0.6, 0.8, -0.07, // groove entry, floor, and exit
    0.4, 0, 8, 0.4, -12, 0, 0.4, 0, -8, 0.4, // remaining extremes and medians
    0.6, ...new Array<number>(10).fill(0.5), // arc shoulders
  ];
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

  const section: IAutoMovieViewChain.ISection =
    AutoMovieHumanConicSection.chain(values, layout);
  TestValidator.equals("admitted section", section.fault, null);
  TestValidator.predicate(
    "the groove lies between convex walls",
    section.arcs.slice(0, 4).length === 4 &&
      section.arcs[0]!.curvature.every((value) => value > 0) &&
      section.arcs[1]!.curvature.every((value) => value < 0) &&
      section.arcs[2]!.curvature.every((value) => value < 0) &&
      section.arcs[3]!.curvature.every((value) => value > 0),
  );
  TestValidator.equals("no diagnostic", loft.diagnostics, []);
  if (loft.chain === null) throw new Error("the family was not realized");
  const chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> = loft.chain;

  // The section's point at a station and chart phase, measured from the path point there.
  function at(s: number, t: number): [number, number] {
    const p: number[] = AutoMovieEngineLoftPoint.point(chain, s, t) as number[];
    return [p[0]!, p[1]!];
  }
  const phases: number[] = Array.from(
    { length: 72 },
    (_: unknown, k: number): number => (2 * Math.PI * k) / 72,
  );
  const last: [number, number][] = phases.map((t: number): [number, number] =>
    at(30, t),
  );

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
