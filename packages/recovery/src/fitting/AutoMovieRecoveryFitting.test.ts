import type {
  IAutoMovieRecoveryImageFitPolicy,
  IAutoMovieRecoveryImageObservation,
  IAutoMovieRecoveryResult,
  IAutoMovieRecoverySupportFitPolicy,
} from "@automovie/interface";

import {
  assert,
  describe,
  test,
} from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieRecoveryFitting } from "../index";

const ellipse: IAutoMovieRecoveryImageFitPolicy = {
  family: "aligned-elliptical-sections",
  maxViews: 3,
  maxRows: 12,
  maxSpans: 1,
  maximumResidualPx: 1,
  minimumDirectionRatio: 0.01,
  minimumSplineRatio: 0.01,
};

const support: IAutoMovieRecoverySupportFitPolicy = {
  family: "finite-view-convex-support",
  maxViews: 3,
  maxRows: 12,
  maxSpans: 1,
  maximumResidualPx: 1,
  minimumSplineRatio: 0.01,
  generation: {
    tolerance: 0.01,
    maxPlanes: 64,
    maxEvents: 10_000,
    maxCells: 10_000,
    maxVertices: 10_000,
    minimumDirectionSine: 0.01,
  },
};

describe("AutoMovieRecoveryFitting.fitSupportLoft", () => {
  test("reports only the qualified lateral fit from witnessed supports", () => {
    const result = AutoMovieRecoveryFitting.fitSupportLoft(
      measuredSections(),
      support,
    );
    assert.ok(
      result.success && result.type === "partial",
      result.diagnostics.join(" "),
    );
    assert.deepEqual(result.diagnostics, [
      "Finite-view convex section approximation with supplied cameras and asserted rigidity; hidden concavity, caps and interior remain unobserved",
      "Common-domain interpolation and fitted supports are conditional on segmentation/calibration; true enclosure is not certified",
      "Boundary events and canonical incidence are binary64 numerical constructions, not interval certificates",
    ]);
  });

  test("refuses invalid generation controls at support admission", () => {
    const invalid: readonly [
      keyof IAutoMovieRecoverySupportFitPolicy["generation"],
      number,
    ][] = [
      ["tolerance", 0],
      ["tolerance", -1],
      ["minimumDirectionSine", 0],
      ["minimumDirectionSine", 1],
      ["maxPlanes", 0],
      ["maxPlanes", -1],
      ["maxCells", 0],
      ["maxCells", -1],
      ["maxVertices", 0],
      ["maxVertices", -1],
      ["maxEvents", -1],
    ];
    for (const [key, value] of invalid)
      assertRefusal(
        AutoMovieRecoveryFitting.fitSupportLoft(measuredSections(), {
          ...support,
          generation: { ...support.generation, [key]: value },
        }),
        /invalid-support-fit:/,
        key,
      );
  });

  test("preserves Engine vertex exhaustion and transfers no recovered value", () => {
    assertRefusal(
      AutoMovieRecoveryFitting.fitSupportLoft(measuredSections(), {
        ...support,
        generation: { ...support.generation, maxVertices: 1 },
      }),
      /support-vertex-budget-exhausted: no partial mesh transferred/,
      "one vertex cannot encode the supported section",
    );
  });
});

describe("AutoMovieRecoveryFitting control admission", () => {
  test("refuses invalid shared counts, residual and rank limits at both entries", () => {
    for (const key of [
      "maxViews",
      "maxRows",
      "maxSpans",
      "maximumResidualPx",
      "minimumSplineRatio",
    ] as const) {
      assertRefusal(
        AutoMovieRecoveryFitting.fitImageLoft(measuredSections(), {
          ...ellipse,
          [key]: 0,
        }),
        /invalid-image-fit:/,
        key,
      );
      assertRefusal(
        AutoMovieRecoveryFitting.fitSupportLoft(measuredSections(), {
          ...support,
          [key]: 0,
        }),
        /invalid-support-fit:/,
        key,
      );
    }
  });

  test("refuses an elliptic fit with a zero direction threshold", () => {
    assertRefusal(
      AutoMovieRecoveryFitting.fitImageLoft(measuredSections(), {
        ...ellipse,
        minimumDirectionRatio: 0,
      }),
      /invalid-image-fit:/,
      "minimumDirectionRatio",
    );
  });
});

function assertRefusal(
  result: IAutoMovieRecoveryResult<unknown>,
  diagnostic: RegExp,
  label: string,
): void {
  assert.equal(result.type, "refused", label);
  assert.equal(result.success, false, label);
  assert.equal("value" in result, false, label);
  assert.match(result.diagnostics.join(" "), diagnostic, label);
}

function measuredSections(): IAutoMovieRecoveryImageObservation {
  return {
    objectId: "four-constant-support-rows",
    frame: "registered-millimetres",
    cohort: "analytic",
    method: "fixed-background-channel-distance-v1",
    views: [0, Math.PI / 4, Math.PI / 2].map(
      (
        azimuthRadians: number,
        index: number,
      ): IAutoMovieRecoveryImageObservation["views"][number] => ({
        id: "section-view-" + index,
        sourceSha256: String(index).repeat(64),
        pixelProvenance: "authored dense orthographic support rows",
        width: 10,
        height: 6,
        camera: {
          type: "horizontal-orthographic",
          calibration: "supplied",
          azimuthRadians,
          pixelPitchMm: 10,
          principalPointPx: [5, 6],
        },
        quantizationMm: 5,
        // Rows 4 to 1 have increasing centres, while columns 3 and 7
        // provide the two interior pixel edges in the supplied chart.
        rows: [15, 25, 35, 45].map((yMm: number) => ({
          yMm,
          lowerMm: -20,
          upperMm: 20,
        })),
      }),
    ),
  };
}
