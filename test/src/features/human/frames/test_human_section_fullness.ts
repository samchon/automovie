import { AutoMovieEngineViewSection } from "@automovie/engine";
import {
  AutoMovieHumanSiteControls,
  AutoMovieHumanTrunkSectionFamily,
} from "@automovie/human";
import type {
  IAutoMovieHumanSectionSource,
  IAutoMovieHumanTrunkViews,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * Tagged girth and shoulder fullness keep their units through site controls
 * and the trunk section family. Scenarios:
 *
 * 1. A girth of 20 pi mm on a 10 mm box solves the circle's shoulder, and a
 *    supplied shoulder stays exact; the source and both jets keep identity.
 * 2. A trunk girth site emits a section whose length is that girth in mm.
 */
export function test_human_section_fullness(): void {
  const millimetres: number = 20 * Math.PI;
  const circle: number = Math.SQRT2 - 1;
  const jet = { first: 0, second: 0 };
  const source: IAutoMovieHumanSectionSource = {
    name: "section fullness units",
    axis: { type: "level", origin: null },
    order: 16,
    samples: 32,
    gap: 5,
    sites: [
      {
        site: "measured",
        station: 20,
        edges: [10, 10, -10, -10],
        fullness: { type: "girth", girth: millimetres, jet },
      },
      {
        site: "sourced",
        station: 30,
        edges: [10, 10, -10, -10],
        fullness: { type: "shoulder", shoulder: circle, jet },
      },
    ],
  };
  const prepared = AutoMovieHumanSiteControls.prepare(source);
  TestValidator.equals(
    "canonical source keeps identity",
    prepared.controls?.input === source,
    true,
  );
  const fullness = prepared.controls?.scalars.fullness;
  if (fullness?.kind !== "shoulder") throw new Error("No section shoulder outline");
  TestValidator.predicate(
    "a circle's taped girth produces its dimensionless shoulder",
    Math.abs(fullness.shoulder.knots[0]!.value - circle) < 1e-5,
  );
  TestValidator.equals(
    "the supplied shoulder remains exact",
    fullness.shoulder.knots[1]!.value,
    circle,
  );
  TestValidator.equals(
    "both source jets are carried by identity",
    fullness.shoulder.knots.map((knot) => knot.jet === jet),
    [true, true],
  );

  const trunk: IAutoMovieHumanTrunkViews.ISite = {
    site: "circle",
    y: 20,
    half: 10,
    front: 10,
    back: -10,
    fullness: { type: "girth", girth: millimetres },
  };
  const plane = AutoMovieHumanTrunkSectionFamily.at(trunk);
  const selected = plane.resolve().fullness;
  if (selected === null) throw new Error("No trunk shoulder for the measured circle");
  const section = plane.section(selected.shoulder);
  const length: number | null = AutoMovieEngineViewSection.length(section);
  TestValidator.predicate(
    "the emitted circle retains its girth in millimetres",
    length !== null && Math.abs(length - millimetres) < 1e-5,
  );
}
