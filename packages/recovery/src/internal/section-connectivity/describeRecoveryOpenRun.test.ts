import { recoveryPrismOracle } from "../../../../../tooling/test-runner/src/support/recovery/recoveryPrismOracle";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { describeRecoveryOpenRun } from "./describeRecoveryOpenRun";

describe("describeRecoveryOpenRun", (): void => {
  /** The prism's saved stations, each given one open arc with the stated fit metadata. */
  function bundle(estimates: readonly number[], met: readonly boolean[]): recoveryPrismOracle.Input {
    const input: recoveryPrismOracle.Input = recoveryPrismOracle.makeInput(false);
    input.reports.forEach((report, ordinal: number): void => {
      const y: number = report.coordinateMm;
      report.open.push({
        curve: {
          type: "cubicBezier", name: `line.${ordinal}`, closed: false, unit: "mm", phaseUnit: "mm",
          phaseIntervals: ordinal === 0 ? [1, 2] : [3],
          spans: ordinal === 0
            ? [[[6, y, 0], [6.25, y, 0], [6.5, y, 0], [7, y, 0]], [[7, y, 0], [7.5, y, 0], [8, y, 0], [9, y, 0]]]
            : [[[6, y, 0], [7, y, 0], [8, y, 0], [9, y, 0]]],
        },
        sampleMaximumMm: 0,
        polylineUpperEstimateMm: estimates[ordinal],
        toleranceMet: met[ordinal],
        observationsPerSpan: 2,
        handleFallbacks: 0,
      });
    });
    return input;
  }
  const nodes = [{ section: 0, arc: 0 }, { section: 1, arc: 0 }];

  test("names each addressed curve, sums its spans and keeps the greatest qualified estimate", (): void => {
    assert.deepEqual(describeRecoveryOpenRun(bundle([0.25, 0.5], [true, false]), nodes), {
      curves: ["line.0", "line.1"],
      diagnostics: [],
      fitTargetMisses: 1,
      unqualifiedFitMetadata: 0,
      fitPolylineUpperEstimateMaximumMm: 0.5,
      sourceSpans: 3,
    });
  });

  test("makes the run maximum unavailable once a node lacks its qualification estimate", (): void => {
    const described = describeRecoveryOpenRun(bundle([-1, 0.5], [true, true]), nodes);
    assert.equal(described.fitPolylineUpperEstimateMaximumMm, null);
    assert.equal(described.unqualifiedFitMetadata, 1);
    assert.deepEqual(described.diagnostics, ["Open path 0:0 fit qualification metadata is unavailable"]);
  });
});
