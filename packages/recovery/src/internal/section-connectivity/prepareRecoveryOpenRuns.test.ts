import type { IAutoMovieRecoveryOpenContinuation } from "@automovie/interface";

import { recoveryPrismOracle } from "../../../../../tooling/test-runner/src/support/recovery/recoveryPrismOracle";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareRecoveryOpenRuns } from "./prepareRecoveryOpenRuns";

describe("prepareRecoveryOpenRuns", (): void => {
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
        intervals: [{ beforeSection: 0, afterSection: 1, pairs: [{ before: 0, after: 0, reverseAfter: true }], unresolved: [] }],
        orientations: [[1], [1]],
        diagnostics: [],
        resolutionMm: 0.5,
        maxVerticesPerRun: 1024,
      },
    };
  }

  test("plans the saved adjacency with its reversal for either interpolation", (): void => {
    const { bundle, graph } = twoSavedStations();
    const edge = { before: { section: 0, arc: 0 }, after: { section: 1, arc: 0 }, pairOrdinal: 0, reverse: true };
    const operators: Parameters<typeof prepareRecoveryOpenRuns>[2][] = ["ruled", "quadratic"];
    for (const operator of operators) {
      const planned = prepareRecoveryOpenRuns(bundle, graph, operator);
      assert.deepEqual(planned.incoming.get("1:0"), edge);
      assert.deepEqual(planned.outgoing.get("0:0"), edge);
      assert.equal(planned.pairs, 1);
    }
  });

  test("refuses a nonpositive tolerance and an incomplete sidecar", (): void => {
    const { bundle, graph } = twoSavedStations();
    assert.throws(
      () => prepareRecoveryOpenRuns({ ...bundle, policy: { ...bundle.policy, toleranceMm: 0 } }, graph, "ruled"),
      /positive physical approximation budget/u,
    );
    const incomplete: IAutoMovieRecoveryOpenContinuation[] = [{ ...graph, intervals: [] }, { ...graph, orientations: [[1]] }];
    for (const invalid of incomplete)
      assert.throws(
        () => prepareRecoveryOpenRuns(bundle, invalid, "ruled"),
        /complete source-free open-continuation sidecar/u,
      );
  });
});
