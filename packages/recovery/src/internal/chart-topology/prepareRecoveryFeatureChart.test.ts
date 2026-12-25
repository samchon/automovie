import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRecoveryFeatureChartPreparation } from "@automovie/interface";

import { prepareRecoveryFeatureChart } from "./prepareRecoveryFeatureChart";

describe("prepareRecoveryFeatureChart", (): void => {
  /** Two unit squares sharing the crease 1-4 between original faces 10 and 13. */
  const strip: IAutoMovieRecoveryFeatureChartPreparation.IInput = {
    name: "strip",
    verticesMm: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [0, 1, 0], [1, 1, 0], [2, 1, 0]],
    triangles: [[0, 1, 4], [0, 4, 3], [1, 2, 5], [1, 5, 4]],
    physicalKeys: ["p0", "p1", "p2", "p3", "p4", "p5"],
    occurrenceKeys: ["o0", "o1", "o2", "o3", "o4", "o5"],
    triangleSourceFaces: [10, 11, 12, 13],
    featureEdges: [{ a: 1, b: 4, sourceEdge: "crease", sourceFaces: [10, 13], angleDegrees: 90 }],
    cornerDegrees: 45,
    maxCharts: 2,
  };

  test("prepares each cut square as a four-sided chart of its own original faces", (): void => {
    const prepared: IAutoMovieRecoveryFeatureChartPreparation.IResult = prepareRecoveryFeatureChart(strip);
    assert.deepEqual(prepared.unsupported, []);
    assert.deepEqual(prepared.charts.map((chart) => chart.name), ["strip.feature.0", "strip.feature.1"]);
    assert.deepEqual(
      prepared.charts.map((chart): number[] => [...chart.sourceFaces].sort((a: number, b: number): number => a - b)).sort((a, b): number => a[0] - b[0]),
      [[10, 11], [12, 13]],
    );
    // A unit square's four right-angle corners each end two one-edge sides.
    for (const chart of prepared.charts)
      assert.deepEqual(chart.sides.map((side: number[]): number => side.length), [2, 2, 2, 2]);
    assert.equal(prepared.featureArcs, 1);
    assert.equal(prepared.observationDisplacementUpperMm, 0);
  });

  test("cuts at 45 degrees where the corner threshold has no meaning", (): void => {
    const { findings, ...rest } = prepareRecoveryFeatureChart({ ...strip, cornerDegrees: 0 });
    assert.deepEqual(rest, prepareRecoveryFeatureChart(strip));
    assert.deepEqual(findings?.map((finding) => finding.path), ["$input.cornerDegrees"]);
  });

  test("records charts past the remaining budget as unsupported, and every one when none remains", (): void => {
    const limited: IAutoMovieRecoveryFeatureChartPreparation.IResult = prepareRecoveryFeatureChart({ ...strip, maxCharts: 1 });
    assert.deepEqual(limited.charts.map((chart) => chart.name), ["strip.feature.0"]);
    assert.deepEqual(
      limited.unsupported.map((item) => [item.chart, item.code, item.reason]),
      [["strip.feature.1", "limit", "feature-chart-work-prefix-exhausted"]],
    );
    const spent: IAutoMovieRecoveryFeatureChartPreparation.IResult = prepareRecoveryFeatureChart({ ...strip, maxCharts: -1 });
    assert.deepEqual(spent.charts, []);
    assert.deepEqual(spent.unsupported.map((item) => item.code), ["limit", "limit"]);
  });
});
