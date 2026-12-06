import type { IAutoMovieRecoveryFeatureChartCuts } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createRecoveryFeatureChartCuts } from "./createRecoveryFeatureChartCuts";

describe("createRecoveryFeatureChartCuts", (): void => {
  /**
   * Two unit squares side by side, each split on its diagonal. The shared edge
   * 1-4 is a crease between original faces 10 and 13; both its ends lie on the
   * outer boundary, so cutting it leaves two edge components.
   */
  const strip: IAutoMovieRecoveryFeatureChartCuts.IInput = {
    verticesMm: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [0, 1, 0], [1, 1, 0], [2, 1, 0]],
    triangles: [[0, 1, 4], [0, 4, 3], [1, 2, 5], [1, 5, 4]],
    physicalKeys: ["p0", "p1", "p2", "p3", "p4", "p5"],
    occurrenceKeys: ["o0", "o1", "o2", "o3", "o4", "o5"],
    triangleSourceFaces: [10, 11, 12, 13],
    featureEdges: [{ a: 1, b: 4, sourceEdge: "crease", sourceFaces: [10, 13], angleDegrees: 90 }],
  };
  function sorted(values: readonly string[]): string[] {
    return [...values].sort();
  }

  test("splits the strip at its crease into two square charts with two banks", (): void => {
    const cut: IAutoMovieRecoveryFeatureChartCuts.IResult = createRecoveryFeatureChartCuts(strip);
    const charts = [...cut.charts].sort((a, b): number => Math.min(...a.triangleSourceFaces) - Math.min(...b.triangleSourceFaces));
    assert.deepEqual(
      charts.map((chart) => [sorted(chart.triangleSourceFaces.map(String)), sorted(chart.physicalKeys), chart.triangles.length]),
      [
        [["10", "11"], ["p0", "p1", "p3", "p4"], 2],
        [["12", "13"], ["p1", "p2", "p4", "p5"], 2],
      ],
    );
    // Each square keeps its corners exactly and is bounded by one four-vertex cycle.
    for (const chart of charts) {
      assert.deepEqual(chart.cycles.map((cycle: number[]): number => cycle.length), [4]);
      chart.physicalKeys.forEach((key: string, local: number): void =>
        assert.deepEqual(chart.verticesMm[local], strip.verticesMm[strip.physicalKeys.indexOf(key)]),
      );
    }
    // The crease ends gain one fan occurrence each; every occurrence stays unique.
    const occurrences: string[] = charts.flatMap((chart) => chart.occurrenceKeys);
    assert.equal(new Set(occurrences).size, 8);
    assert.equal(cut.seams.length, 1);
    const [seam] = cut.seams;
    assert.deepEqual([seam.kind, seam.closed, sorted(seam.physicalPath)], ["crease", false, ["p1", "p4"]]);
    assert.deepEqual(sorted(seam.banks.map((bank): string => String(bank.chart))), ["0", "1"]);
    assert.equal(cut.observationDisplacementUpperMm, 0);
  });

  test("refuses misaligned, conflicting, disconnected and unprovenanced feature sources", (): void => {
    const refuse = (input: IAutoMovieRecoveryFeatureChartCuts.IInput, pattern: RegExp): void =>
      assert.throws(() => createRecoveryFeatureChartCuts(input), pattern);
    refuse({ ...strip, occurrenceKeys: ["o0", "o0", "o2", "o3", "o4", "o5"] }, /unique occurrence keys/u);
    refuse({ ...strip, triangleSourceFaces: [10, 11, 12] }, /original face owners are required/u);
    refuse({ ...strip, physicalKeys: ["p0", "p1", "p2", "p3", "p4", "p0"] }, /conflicting coordinates/u);
    // Two triangles sharing no vertex are two components.
    refuse({ ...strip, triangles: [[0, 1, 3], [2, 5, 4]], triangleSourceFaces: [10, 11], featureEdges: [] }, /edge-connected/u);
    refuse({ ...strip, featureEdges: [{ ...strip.featureEdges[0], a: 0, b: 1 }] }, /unique interior edges/u);
    refuse({ ...strip, featureEdges: [{ ...strip.featureEdges[0], sourceEdge: "" }] }, /unique interior edges/u);
    refuse({ ...strip, featureEdges: [{ ...strip.featureEdges[0], sourceFaces: [10, 12] }] }, /declared original face pair/u);
  });
});
