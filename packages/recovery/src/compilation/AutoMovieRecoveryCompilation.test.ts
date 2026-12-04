import type {
  IAutoMovieRecoveryImageLoft,
  IAutoMovieRecoveryImageLoftBudget,
  IAutoMovieRecoverySupportLoft,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieRecoveryCompilation } from "../index";

const imageBudget: IAutoMovieRecoveryImageLoftBudget = {
  tolerance: 1e-4,
  maxCells: 20_000,
  maxVertices: 30_000,
};

describe("AutoMovieRecoveryCompilation saved image lofts", () => {
  test("retains the lower anchor and scales legacy ellipse and support intervals", () => {
    const compiled = [
      AutoMovieRecoveryCompilation.compileImageLoft(imageLoft(), imageBudget),
      AutoMovieRecoveryCompilation.compileSupportLoft(supportLoft(), {
        tolerance: 1e-6,
        maxPlanes: 4,
        maxEvents: 0,
        maxCells: 4,
        maxVertices: 16,
        minimumDirectionSine: 1e-6,
      }),
    ];
    for (const outcome of compiled) {
      assert.ok("value" in outcome, outcome.diagnostics.join(" "));
      const heights: number[] = outcome.value.construction.flatMap((line) =>
        line.points.map((point): number => point[1]),
      );
      // A 1.5 height scale on [1, 3] keeps the lower metre and produces [1, 4].
      assert.ok(Math.abs(Math.min(...heights) - 1) <= 1e-12, outcome.operator);
      assert.ok(Math.abs(Math.max(...heights) - 4) <= 1e-12, outcome.operator);
    }
  });

  test("refuses invalid elliptic atlas controls without returning geometry", () => {
    const recipe = imageLoft();
    for (const invalid of [
      { tolerance: 0 },
      { maxCells: 0 },
      { maxVertices: 2 },
    ]) {
      const refusal = AutoMovieRecoveryCompilation.compileImageLoft(recipe, {
        ...imageBudget,
        ...invalid,
      });
      assert.equal(refusal.success, false);
      assert.equal(refusal.type, "refused");
      assert.equal("value" in refusal, false);
      assert.ok(
        refusal.diagnostics.some((line: string): boolean =>
          line.startsWith("invalid-image-loft-budget"),
        ),
        JSON.stringify(invalid),
      );
    }
  });

  test("uses budget controls without replacing saved atlas identity or coefficients", () => {
    const recipe = imageLoft();
    const configured: IAutoMovieRecoveryImageLoftBudget = {
      tolerance: 0.002,
      maxCells: 1,
      maxVertices: 3,
    };
    const conflicting = {
      ...configured,
      topologyDomain: "budget-does-not-own-identity",
      loft: {
        spans: [
          {
            ...recipe.loft.spans[0]!,
            interval: { lowerY: 1, upperY: 3 },
            radiusX: [4, 4, 4, 4],
          },
        ],
      },
    };
    const result = AutoMovieRecoveryCompilation.compileImageLoft(recipe, conflicting);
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

const savedModel = {
  objectId: "legacy-loft",
  frame: "fixture",
  dimensions: { widthScale: 1, depthScale: 1, heightScale: 1.5 },
};

const observedCoverage = {
  endCaps: "unobserved",
  interior: "unobserved",
  cameras: "supplied",
} as const;

// Persisted legacy recipes represent their height interval with two numbers.
function imageLoft(): IAutoMovieRecoveryImageLoft {
  return JSON.parse(
    JSON.stringify({
      ...savedModel,
      family: "aligned-elliptical-sections",
      coverage: {
        ...observedCoverage,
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

function supportLoft(): IAutoMovieRecoverySupportLoft {
  return JSON.parse(
    JSON.stringify({
      ...savedModel,
      family: "finite-view-convex-support",
      coverage: {
        ...observedCoverage,
        lateralSurface: "inferred-finite-view-convex-support",
        hiddenConcavities: "unobserved",
        enclosure: "not-certified",
      },
      loft: {
        planes: [
          { id: "right", normal: [1, 0] },
          { id: "front", normal: [0, 1] },
          { id: "left", normal: [-1, 0] },
          { id: "back", normal: [0, -1] },
        ],
        spans: [
          {
            interval: [1, 3],
            offsets: [
              [2, 2, 2, 2],
              [1, 1, 1, 1],
              [1, 1, 1, 1],
              [1, 1, 1, 1],
            ],
          },
        ],
      },
    }),
  );
}
