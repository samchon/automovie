import type { IAutoMovieRecoveryOpenContinuation } from "@automovie/interface";

import { recoveryPrismOracle } from "../../../../../tooling/test-runner/src/support/recovery/recoveryPrismOracle";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { reconstructRecoveryOpenRun } from "./reconstructRecoveryOpenRun";

describe("reconstructRecoveryOpenRun", (): void => {
  /** The prism's two saved stations, each with one open straight arc, paired once. */
  function twoSavedStations(): { bundle: recoveryPrismOracle.Input; graph: IAutoMovieRecoveryOpenContinuation } {
    const bundle: recoveryPrismOracle.Input = recoveryPrismOracle.makeInput(false);
    for (const report of bundle.reports) {
      const y: number = report.coordinateMm;
      report.open.push({
        curve: {
          type: "cubicBezier", name: `line.${y}`, closed: false, unit: "mm", phaseUnit: "mm",
          phaseIntervals: [3],
          spans: [[[6, y, 0], [7, y, 0], [8, y, 0], [9, y, 0]]],
        },
        sampleMaximumMm: 0, polylineUpperEstimateMm: 0, toleranceMet: true, observationsPerSpan: 2, handleFallbacks: 0,
      });
    }
    return {
      bundle,
      graph: {
        criticalPolicy: "boundary-regular-path-v1",
        intervals: [{ beforeSection: 0, afterSection: 1, pairs: [{ before: 0, after: 0, reverseAfter: false }], unresolved: [] }],
        orientations: [[1], [1]],
        diagnostics: [],
        resolutionMm: 0.5,
        maxVerticesPerRun: 1024,
      },
    };
  }

  test("generates one run through the single saved pair", (): void => {
    const { bundle, graph } = twoSavedStations();
    const reconstructed = reconstructRecoveryOpenRun(bundle, graph);
    assert.equal(reconstructed.openReports.generatedRuns, 1);
    assert.equal(reconstructed.openReports.pairs, 1);
    assert.equal(reconstructed.openReports.unsupportedGroups, 0);
  });

  test("refuses missing interval and orientation rows", (): void => {
    const { bundle, graph } = twoSavedStations();
    const incomplete: IAutoMovieRecoveryOpenContinuation[] = [{ ...graph, intervals: [] }, { ...graph, orientations: [[1]] }];
    for (const invalid of incomplete)
      assert.throws(
        () => reconstructRecoveryOpenRun(bundle, invalid),
        /complete source-free open-continuation sidecar/u,
      );
  });
});
