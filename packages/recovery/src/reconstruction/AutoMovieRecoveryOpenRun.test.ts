import type {
  IAutoMovieCubicBezierCurve64,
  IAutoMovieRecoveryOpenContinuation,
} from "@automovie/interface";

import { recoveryPrismOracle } from "../../../../tooling/test-runner/src/support/recovery/recoveryPrismOracle";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieRecoveryOpenRun } from "../index";

describe("AutoMovieRecoveryOpenRun.normalizePath", () => {
  test("normalizes widths and reverses both spans and controls together", () => {
    const curve = rightAnglePath();
    const forward = AutoMovieRecoveryOpenRun.normalizePath(curve, false);
    const backward = AutoMovieRecoveryOpenRun.normalizePath(curve, true);
    const a = curve.spans[0]!;
    const b = curve.spans[1]!;
    assert.equal(forward.phaseUnit, "normalized");
    assert.deepEqual(forward.spans, [a, b]);
    assert.deepEqual(backward.spans, [
      [b[3], b[2], b[1], b[0]],
      [a[3], a[2], a[1], a[0]],
    ]);

    // Widths one and three divide by their sum four.
    for (const [normalized, first, second] of [
      [forward, 0.25, 0.75],
      [backward, 0.75, 0.25],
    ] as const) {
      const [left, right] = normalized.phaseIntervals;
      assert.ok(Math.abs(left! - first) <= 1e-15);
      assert.ok(Math.abs(right! - second) <= 1e-15);
      assert.ok(Math.abs(left! + right! - 1) <= 1e-15);
    }
  });

  test("refuses a closed path", () => {
    assert.throws(
      () =>
        AutoMovieRecoveryOpenRun.normalizePath(
          { ...rightAnglePath(), closed: true },
          false,
        ),
      /Saved open cubic millimetre authority required/,
    );
  });
});

describe("AutoMovieRecoveryOpenRun saved adjacency", () => {
  test("maps the single directed pair and retains its reversal in both preparations", () => {
    const { bundle, graph } = twoSavedStations();
    for (const reverse of [false, true]) {
      graph.intervals[0]!.pairs[0]!.reverseAfter = reverse;
      const edge = {
        before: { section: 0, arc: 0 },
        after: { section: 1, arc: 0 },
        pairOrdinal: 0,
        reverse,
      };
      const local = AutoMovieRecoveryOpenRun.prepareLocalContinuation(
        bundle,
        graph,
      );
      const planned = AutoMovieRecoveryOpenRun.prepareOpenRuns(
        bundle,
        graph,
        "ruled",
      );
      assert.deepEqual(local.outgoing.get("0:0"), edge);
      assert.deepEqual(planned.incoming.get("1:0"), edge);
    }
    graph.intervals[0]!.pairs[0]!.reverseAfter = false;
    assert.equal(
      AutoMovieRecoveryOpenRun.reconstructOpen(bundle, graph).openReports
        .generatedRuns,
      1,
    );
  });

  test("refuses missing interval and orientation rows at every saved-graph entry", () => {
    const { bundle, graph } = twoSavedStations();
    const malformed: IAutoMovieRecoveryOpenContinuation[] = [
      { ...graph, intervals: [] },
      { ...graph, orientations: [[1]] },
    ];
    for (const invalid of malformed) {
      const diagnostic = /complete source-free open-continuation sidecar/;
      assert.throws(
        () => AutoMovieRecoveryOpenRun.prepareLocalContinuation(bundle, invalid),
        diagnostic,
      );
      assert.throws(
        () => AutoMovieRecoveryOpenRun.prepareOpenRuns(bundle, invalid, "ruled"),
        diagnostic,
      );
      assert.throws(
        () => AutoMovieRecoveryOpenRun.reconstructOpen(bundle, invalid),
        diagnostic,
      );
    }
  });
});

function rightAnglePath(): IAutoMovieCubicBezierCurve64 {
  return {
    type: "cubicBezier",
    name: "open-right-angle",
    closed: false,
    unit: "mm",
    phaseUnit: "mm",
    phaseIntervals: [1, 3],
    spans: [
      [
        [0, 0, 0],
        [1, 0, 0],
        [2, 0, 0],
        [3, 0, 0],
      ],
      [
        [3, 0, 0],
        [3, 1, 0],
        [3, 2, 0],
        [3, 3, 0],
      ],
    ],
  };
}

interface SavedOpenRun {
  bundle: recoveryPrismOracle.Input;
  graph: IAutoMovieRecoveryOpenContinuation;
}

function twoSavedStations(): SavedOpenRun {
  const bundle: recoveryPrismOracle.Input = recoveryPrismOracle.makeInput(false);
  for (const report of bundle.reports) {
    const y: number = report.coordinateMm;
    report.open.push({
      curve: {
        type: "cubicBezier",
        name: `line.${y}`,
        closed: false,
        unit: "mm",
        phaseUnit: "mm",
        phaseIntervals: [3],
        spans: [
          [
            [6, y, 0],
            [7, y, 0],
            [8, y, 0],
            [9, y, 0],
          ],
        ],
      },
      sampleMaximumMm: 0,
      polylineUpperEstimateMm: 0,
      toleranceMet: true,
      observationsPerSpan: 2,
      handleFallbacks: 0,
    });
  }
  return {
    bundle,
    graph: {
      criticalPolicy: "boundary-regular-path-v1",
      intervals: [
        {
          beforeSection: 0,
          afterSection: 1,
          pairs: [{ before: 0, after: 0, reverseAfter: false }],
          unresolved: [],
        },
      ],
      orientations: [[1], [1]],
      diagnostics: [],
      resolutionMm: 0.5,
      maxVerticesPerRun: 1024,
    },
  };
}
