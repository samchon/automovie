import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareRecoveryChartIncidence } from "./prepareRecoveryChartIncidence";

type Input = Parameters<typeof prepareRecoveryChartIncidence>[0];

const chart: Input = {
  vertices: [[0, 0, 4], [3, 0, 4], [3, 2, 4], [0, 2, 4]],
  triangles: [[0, 1, 2], [0, 2, 3]],
  edgeKey: (a: number, b: number): string => a < b ? a + ":" + b : b + ":" + a,
  fail: (reason: string): never => { throw new Error(reason); },
  onFace: (): void => {},
  invalidAddress: "invalid chart address",
  invalidArea: "collapsed chart face",
  duplicate: "duplicate chart face",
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
  assert.deepEqual(result.edges.get("0:2"), [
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
    [{ triangles: [[0, 1, 4]] }, /invalid chart address/],
    [{
      vertices: [[0, 0, 4], [3, 0, 4], [6, 0, 4], [0, 2, 4]],
      triangles: [[0, 1, 2]],
    }, /collapsed chart face/],
    [{ triangles: [[0, 1, 2], [2, 1, 0]] }, /duplicate chart face/],
  ];
  for (const [edit, reason] of cases)
    assert.throws(() => prepareRecoveryChartIncidence({ ...chart, ...edit }), reason);
});
