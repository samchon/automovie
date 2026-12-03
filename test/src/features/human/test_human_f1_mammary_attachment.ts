import { AutoMovieEngineLoftViewFullSource } from "@automovie/engine";
import {
  AutoMovieHumanF1,
  AutoMovieHumanF1NativeLaw,
  AutoMovieHumanConicLoft as Loft,
} from "@automovie/human";
import { TestValidator } from "@nestia/e2e";

import { FamilyConicBodyCaseResolve } from "../../reference-conics/FamilyConicBodyCaseResolve";
import { FamilyConicBodyCases } from "../../reference-conics/FamilyConicBodyCases";

/**
 * The expanded F1 case publishes both changed mammary attachments on their
 * actual sampled sources and keeps the original skeletal courses.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the expanded case and its material publication contract.
 * @evidence contracts/development/testing.md#behavioral-verification Exercises native assembly and native family sampling, and re-reads both ports at four columns on their actual sources.
 * @evidence contracts/development/testing.md#independent-expectations Advancing material must move the rail domain while preserving both courses and publishing the final source points at the issued addresses.
 * @evidence contracts/development/testing.md#distinguishing-cases Checks both sides independently against baseline and separately checks the current host and child of each port.
 * @evidence contracts/development/testing.md#execution-ownership Manages one prepared bank and native invocation in memory without a renderer or external assets.
 */
export function test_human_f1_mammary_attachment(): void {
  const original = AutoMovieHumanF1.assemble();
  const baseline = AutoMovieHumanF1.constructionFrom(original);
  const prepared = AutoMovieHumanF1NativeLaw.prepare(
    original,
    baseline.sources,
  );
  const expanded = FamilyConicBodyCases.CASES.find(
    ({ id }) => id === "tissue-1.2",
  )!;
  const scenario = FamilyConicBodyCaseResolve.resolve(
    expanded,
    prepared.fields,
  );
  if (!("resolved" in scenario)) throw new Error(scenario.unresolved);

  const placed = AutoMovieHumanF1.nativeFrom(
    scenario.resolved.fields,
    prepared,
  );
  const chest = AutoMovieEngineLoftViewFullSource.create(
    Loft.source(placed.body.trunk),
  );
  const breast = placed.body.breast;
  for (const family of [breast, Loft.mirror(breast, breast.name + ".mirror")]) {
    const { name, knots } = family;
    const before = baseline.sources.get(name)!;
    const after = Loft.part(family, knots);
    const spec = placed.nativePorts!.get(name)!;
    TestValidator.predicate(
      name + " material advanced",
      after.stations[0]! > before.stations[0]!,
    );

    const station = spec.railStations[0]!;
    TestValidator.equals(
      name + " course",
      after.axis.at(station),
      before.axis.at(station),
    );
    TestValidator.predicate(
      name + " relative rail",
      Math.abs(station - after.stations[0]! - spec.railDistances[0]!) < 1e-9,
    );
    const mound = AutoMovieEngineLoftViewFullSource.create(after);
    const ring = mound.pointAt(station);
    for (const quarter of [0, 1, 2, 3]) {
      const row = spec.rows[Math.floor((quarter * spec.rows.length) / 4)]!;
      TestValidator.equals(
        name + " actual chest",
        row.actualParent,
        chest.point(...row.parentAddress),
      );
      const point = ring(row.targetChildAddress[1]);
      TestValidator.predicate(
        name + " actual mound",
        point.every((value, k) => Math.abs(value - row.actualChild[k]!) < 1e-8),
      );
    }
  }
}
