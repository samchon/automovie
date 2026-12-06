import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { analyzeRecoveryMultiBoundaryChart } from "./analyzeRecoveryMultiBoundaryChart";

describe("analyzeRecoveryMultiBoundaryChart", (): void => {
  /** A planar annulus with four equal radial edges and an area of 12 square millimetres. */
  const verticesMm: [number, number, number][] = [
    [-2, -2, 0], [2, -2, 0], [2, 2, 0], [-2, 2, 0],
    [-1, -1, 0], [1, -1, 0], [1, 1, 0], [-1, 1, 0],
  ];
  const vertexKeys: string[] = [
    "outer-a", "outer-b", "outer-c", "outer-d",
    "inner-a", "inner-b", "inner-c", "inner-d",
  ];
  const triangles: [number, number, number][] = [
    [0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5],
    [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7],
  ];

  test("resolves equal cuts by physical key and keeps one area-preserving boundary", (): void => {
    for (const order of [triangles, [...triangles].reverse()]) {
      const chart = analyzeRecoveryMultiBoundaryChart({
        verticesMm,
        vertexKeys,
        triangles: order,
        cycles: [[4, 7, 6, 5], [0, 1, 2, 3]],
      });
      // Two boundary cycles need one cut; its two ends are duplicated.
      assert.equal(chart.cutEdges, 1);
      assert.equal(chart.duplicatedFanVertices, 2);
      assert.equal(chart.sourceAreaDifferenceMm2, 0);
      assert.equal(chart.triangles.length, 8);
      assert.deepStrictEqual(
        chart.boundaryCycle.map((index: number): string => chart.vertexKeys[index]),
        [
          "inner-a",
          "outer-a", "outer-b", "outer-c", "outer-d",
          "outer-a",
          "inner-a", "inner-d", "inner-c", "inner-b",
        ],
      );
    }
  });
});
