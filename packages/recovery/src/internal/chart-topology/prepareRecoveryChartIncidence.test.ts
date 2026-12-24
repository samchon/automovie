import assert from "node:assert/strict";
import { test } from "vitest";
import { keyRecoveryMeshEdge } from "../mesh-topology/keyRecoveryMeshEdge";
import { prepareRecoveryChartIncidence } from "./prepareRecoveryChartIncidence";

type Input = Parameters<typeof prepareRecoveryChartIncidence>[0];

const chart: Input = {
  vertices: [[0, 0, 4], [3, 0, 4], [3, 2, 4], [0, 2, 4]],
  triangles: [[0, 1, 2], [0, 2, 3]],
  fail: (reason: string): never => { throw new Error(reason); },
  onFace: (): void => {},
};

test("retains opposite diagonal incidences, vertex links and measured face order", (): void => {
  const observed: number[][] = [];
  const result = prepareRecoveryChartIncidence({
    ...chart,
    onFace: (face, _, geometry): void => {
      observed.push([face, geometry.areaMm2, ...geometry.normal]);
    },
  });

  // Each oriented half of the 3 mm by 2 mm rectangle has area 3 mm².
  assert.deepEqual(observed, [[0, 3, 0, 0, 6], [1, 3, 0, 0, 6]]);
  assert.deepEqual(result.edges.get(keyRecoveryMeshEdge(0, 2)), [
    { a: 2, b: 0, face: 0 },
    { a: 0, b: 2, face: 1 },
  ]);
  assert.deepEqual(result.links[0], new Map([
    [1, new Set([2])],
    [2, new Set([1, 3])],
    [3, new Set([2])],
  ]));
});

test("refuses invalid, collapsed and previously visited faces at the owning boundary", (): void => {
  const cases: readonly [Partial<Input>, RegExp][] = [
    [{ triangles: [[0, 1, 4]] }, /triangle addresses are invalid/],
    [{
      vertices: [[0, 0, 4], [3, 0, 4], [6, 0, 4], [0, 2, 4]],
      triangles: [[0, 1, 2]],
    }, /a triangle area is collapsed/],
    [{ triangles: [[0, 1, 2], [2, 1, 0]] }, /duplicate triangles are unsupported/],
  ];
  for (const [edit, reason] of cases)
    assert.throws(() => prepareRecoveryChartIncidence({ ...chart, ...edit }), reason);
});
