import { AutoMovieEngineFilmTolerance } from "@automovie/engine";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { admitMaterialContact } from "./admitMaterialContact";

describe("admitMaterialContact", () => {
  const SITE: number = AutoMovieEngineFilmTolerance.SITE;
  // Particle 1 sits at the origin; particles 0 and 2 are far from it.
  const positions: Float64Array = new Float64Array([9, 8, 7, 0, 0, 0, -9, -9, -9]);

  test("admits the hand on the particle and on the site bound", () => {
    admitMaterialContact(1, positions, { x: 0, y: 0, z: 0 });
    admitMaterialContact(1, positions, { x: 0, y: -SITE, z: 0 });
  });

  test("refuses a gap beyond the site bound with its Euclidean value", () => {
    assert.throws(
      () => admitMaterialContact(1, positions, { x: 0.6 * 2 * SITE, y: 0, z: 0.8 * 2 * SITE }),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.axis === "particle" &&
        Math.abs((error.value as number) - 2 * SITE) < 1e-12,
    );
  });

  test("reads the selected particle's own triple", () => {
    assert.throws(
      () => admitMaterialContact(0, positions, { x: 0, y: 0, z: 0 }),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        Math.abs((error.value as number) - Math.hypot(9, 8, 7)) < 1e-12,
    );
  });
});
