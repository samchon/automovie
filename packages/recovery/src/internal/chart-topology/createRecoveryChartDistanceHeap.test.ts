import { assert, test } from "../../../../../test/src/support/unit";
import { analyzeRecoveryMultiBoundaryChart } from "./analyzeRecoveryMultiBoundaryChart";
import { createRecoveryChartDistanceHeap } from "./createRecoveryChartDistanceHeap";
import { prepareRecoveryAnnularChart } from "./prepareRecoveryAnnularChart";

test("prioritizes shortest chart distance, source key and left-child ties", (): void => {
  const keys = ["z", "a", "a", "b", "root"];
  const queue = createRecoveryChartDistanceHeap(keys);
  const other = createRecoveryChartDistanceHeap(keys);
  queue.push(4, 0);
  queue.push(1, 1);
  queue.push(2, 1);
  queue.push(0, 1);
  other.push(3, 0.25);
  assert.equal(queue.size(), 4);
  assert.deepStrictEqual(
    Array.from({ length: 4 }, (): ReturnType<typeof queue.pop> => queue.pop()),
    [
      { vertex: 4, distance: 0 },
      { vertex: 1, distance: 1 },
      { vertex: 2, distance: 1 },
      { vertex: 0, distance: 1 },
    ],
  );
  assert.equal(queue.size(), 0);
  assert.deepStrictEqual(other.pop(), { vertex: 3, distance: 0.25 });
  queue.push(0, 2);
  assert.deepStrictEqual(queue.pop(), { vertex: 0, distance: 2 });
});

/** A planar annulus with four equal radial edges and an area of 12 square millimetres. */
const ANNULUS = {
  verticesMm: [
    [-2, -2, 0],
    [2, -2, 0],
    [2, 2, 0],
    [-2, 2, 0],
    [-1, -1, 0],
    [1, -1, 0],
    [1, 1, 0],
    [-1, 1, 0],
  ],
  vertexKeys: [
    "outer-a", "outer-b", "outer-c", "outer-d",
    "inner-a", "inner-b", "inner-c", "inner-d",
  ],
  triangles: [
    [0, 1, 5],
    [0, 5, 4],
    [1, 2, 6],
    [1, 6, 5],
    [2, 3, 7],
    [2, 7, 6],
    [3, 0, 4],
    [3, 4, 7],
  ],
  outer: [0, 1, 2, 3],
  inner: [4, 7, 6, 5],
} as const;

test("opens the annulus at its nearest admitted anchor and represents both seam banks", (): void => {
  for (const triangles of [ANNULUS.triangles, [...ANNULUS.triangles].reverse()]) {
    const chart = prepareRecoveryAnnularChart({
      verticesMm: ANNULUS.verticesMm,
      vertexKeys: ANNULUS.vertexKeys,
      triangles,
      before: ANNULUS.outer,
      after: ANNULUS.inner,
    });
    assert.deepStrictEqual(chart.seam, [0, 4]);
    assert.equal(chart.seamLengthMm, Math.SQRT2);
    assert.deepStrictEqual(chart.vertexKeys.slice(8), ["outer-a", "inner-a"]);
    assert.deepStrictEqual(chart.sides, [
      [0, 1, 2, 3, 8],
      [8, 9],
      [4, 5, 6, 7, 9],
      [0, 4],
    ]);
  }
});

test("resolves equal cuts by physical key and keeps one area-preserving boundary", (): void => {
  for (const triangles of [ANNULUS.triangles, [...ANNULUS.triangles].reverse()]) {
    const chart = analyzeRecoveryMultiBoundaryChart({
      verticesMm: ANNULUS.verticesMm,
      vertexKeys: ANNULUS.vertexKeys,
      triangles,
      cycles: [ANNULUS.inner, ANNULUS.outer],
    });
    assert.equal(chart.cutEdges, 1);
    assert.equal(chart.duplicatedFanVertices, 2);
    assert.equal(chart.sourceAreaDifferenceMm2, 0);
    assert.equal(chart.triangles.length, 8);
    assert.deepStrictEqual(
      chart.boundaryCycle.map((index: number): string => chart.vertexKeys[index]!),
      [
        "inner-a",
        "outer-a", "outer-b", "outer-c", "outer-d",
        "outer-a",
        "inner-a", "inner-d", "inner-c", "inner-b",
      ],
    );
  }
});
