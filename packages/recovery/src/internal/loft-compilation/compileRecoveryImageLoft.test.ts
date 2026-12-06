import type {
  IAutoMovieRecoveryImageLoft,
  IAutoMovieRecoveryImageLoftBudget,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { compileRecoveryImageLoft } from "./compileRecoveryImageLoft";

describe("compileRecoveryImageLoft", (): void => {
  const budget: IAutoMovieRecoveryImageLoftBudget = {
    tolerance: 1e-4,
    maxCells: 20_000,
    maxVertices: 30_000,
  };

  // Persisted legacy recipes represent their height interval with two numbers.
  function imageLoft(): IAutoMovieRecoveryImageLoft {
    return JSON.parse(
      JSON.stringify({
        objectId: "legacy-loft",
        frame: "fixture",
        dimensions: { widthScale: 1, depthScale: 1, heightScale: 1.5 },
        family: "aligned-elliptical-sections",
        coverage: {
          endCaps: "unobserved",
          interior: "unobserved",
          cameras: "supplied",
          lateralSurface: "inferred-under-aligned-ellipse-prior",
        },
        loft: {
          spans: [
            {
              interval: [1, 3],
              radiusX: [0.02, 0.02, 0.02, 0.02],
              radiusZ: [0.01, 0.01, 0.01, 0.01],
              centreX: [0, 0, 0, 0],
              centreZ: [0, 0, 0, 0],
            },
          ],
        },
      }),
    );
  }

  test("retains the lower anchor and scales a legacy ellipse interval", (): void => {
    const outcome = compileRecoveryImageLoft(imageLoft(), budget);
    assert.ok("value" in outcome, outcome.diagnostics.join(" "));
    const heights: number[] = outcome.value.construction.flatMap((line) => line.points.map((point): number => point[1]));
    // A 1.5 height scale on [1, 3] keeps the lower metre and produces [1, 4].
    assert.ok(Math.abs(Math.min(...heights) - 1) <= 1e-12);
    assert.ok(Math.abs(Math.max(...heights) - 4) <= 1e-12);
  });

  test("refuses invalid elliptic atlas controls without returning geometry", (): void => {
    for (const invalid of [{ tolerance: 0 }, { maxCells: 0 }, { maxVertices: 2 }]) {
      const refusal = compileRecoveryImageLoft(imageLoft(), { ...budget, ...invalid });
      assert.equal(refusal.success, false);
      assert.equal(refusal.type, "refused");
      assert.equal("value" in refusal, false);
      assert.ok(
        refusal.diagnostics.some((line: string): boolean => line.startsWith("invalid-image-loft-budget")),
        JSON.stringify(invalid),
      );
    }
  });

  test("uses budget controls without replacing saved atlas identity or coefficients", (): void => {
    const recipe: IAutoMovieRecoveryImageLoft = imageLoft();
    const configured: IAutoMovieRecoveryImageLoftBudget = { tolerance: 0.002, maxCells: 1, maxVertices: 3 };
    const conflicting = {
      ...configured,
      topologyDomain: "budget-does-not-own-identity",
      loft: {
        spans: [{ ...recipe.loft.spans[0]!, interval: { lowerY: 1, upperY: 3 }, radiusX: [4, 4, 4, 4] }],
      },
    };
    const result = compileRecoveryImageLoft(recipe, conflicting);
    assert.ok("value" in result, result.diagnostics.join(" "));
    assert.equal(result.type, "partial");
    const atlas = result.value.model.parts[0]?.geometry;
    assert.ok(atlas?.type === "bicubic-atlas");
    assert.equal(atlas.tolerance, configured.tolerance);
    assert.equal(atlas.maxCells, configured.maxCells);
    assert.equal(atlas.maxVertices, configured.maxVertices);
    assert.equal(atlas.topologyDomain, "image-loft:legacy-loft");
    assert.ok(Math.abs(atlas.controls[0]!.x - 0.02) <= 1e-12);
  });
});
