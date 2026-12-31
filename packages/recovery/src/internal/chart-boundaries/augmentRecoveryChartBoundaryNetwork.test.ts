import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRecoveryChartBoundaryNetwork } from "../contracts";

import { requireRecoveryValue } from "../test/requireRecoveryValue";
import { createRecoveryChartBoundary } from "./createRecoveryChartBoundary";
import { augmentRecoveryChartBoundaryNetwork } from "./augmentRecoveryChartBoundaryNetwork";
import { createRecoveryChartBoundaryNetworkRegistry } from "./createRecoveryChartBoundaryNetworkRegistry";

describe("augmentRecoveryChartBoundaryNetwork", (): void => {
  // Two 4 mm squares sharing the physical edge b-c, each split into two triangles.
  const left: IAutoMovieRecoveryChartBoundaryNetwork.IInputChart = {
    name: "left",
    verticesMm: [[0, 0, 0], [4, 0, 0], [4, 4, 0], [0, 4, 0]],
    triangles: [[0, 1, 2], [0, 2, 3]],
    physicalKeys: ["a", "b", "c", "d"],
    sides: [[0, 1], [1, 2], [3, 2], [0, 3]],
    insertions: [],
  };
  const right: IAutoMovieRecoveryChartBoundaryNetwork.IInputChart = {
    name: "right",
    verticesMm: [[4, 0, 0], [8, 0, 0], [8, 4, 0], [4, 4, 0]],
    triangles: [[0, 1, 2], [0, 2, 3]],
    physicalKeys: ["b", "e", "f", "c"],
    sides: [[0, 1], [1, 2], [3, 2], [0, 3]],
    insertions: [],
  };
  function network(charts: IAutoMovieRecoveryChartBoundaryNetwork.IInputChart[] = [left, right]): IAutoMovieRecoveryChartBoundaryNetwork.IInput {
    return { charts, owner: createRecoveryChartBoundary({ toleranceMm: 0.01, maxSpans: 16, cornerDegrees: 45 }) };
  }

  test("moves no point when no chart declares a base-edge cut", (): void => {
    const input = network();
    const context = requireRecoveryValue(createRecoveryChartBoundaryNetworkRegistry(input));
    assert.equal(requireRecoveryValue(augmentRecoveryChartBoundaryNetwork(input, context)), 0);
    assert.deepEqual(context.charts.map((chart): number => chart.verticesMm.length), [4, 4]);
  });

  test("reads only the private sides of each disconnected cut bank", (): void => {
    const reads: number[] = [];
    for (const size of [8, 16]) {
      const charts: IAutoMovieRecoveryChartBoundaryNetwork.IInputChart[] = [];
      for (let i = 0; i < size; i++)
        charts.push({
          ...left,
          name: `square-${i}`,
          physicalKeys: left.physicalKeys.map((key) => key + i),
          insertions: [{
            key: `p${i}`, edgeKeys: [`b${i}`, `c${i}`],
            fractionFromFirst: 0.5, pointMm: [4, 2, 0],
          }],
        });
      const input = network(charts);
      const context = requireRecoveryValue(createRecoveryChartBoundaryNetworkRegistry(input));
      let count = 0;
      for (const chart of context.charts)
        chart.physicalKeys = new Proxy(chart.physicalKeys, {
          get(target, key, receiver) {
            if (typeof key === "string" && /^\d+$/u.test(key)) count++;
            return Reflect.get(target, key, receiver);
          },
        });
      assert.equal(requireRecoveryValue(augmentRecoveryChartBoundaryNetwork(input, context)), 0);
      reads.push(count);
      for (const [i, chart] of context.charts.entries()) {
        assert.deepEqual(chart.sides[1].map((id) => chart.physicalKeys[id]), [`b${i}`, `p${i}`, `c${i}`]);
        assert.equal(chart.triangles.length, 3);
      }
      assert.equal(context.diagnostics.filter((line) =>
        line.includes(`for ${size - 1} base authorities`)).length, size);
    }
    // Four canonical keys and the two endpoints of each of four sides.
    assert.deepEqual(reads, [12 * 8, 12 * 16]);
  });

  test("inserts out-of-order cuts along opposite banks and retains every child face", (): void => {
    const input = network([{
      ...left,
      insertions: [3, 1, 2].map((y) => ({
        key: `p${y}`, edgeKeys: ["c", "b"], fractionFromFirst: 1 - y / 4, pointMm: [4, y, 0],
      })),
    }, { ...right, sides: [[2, 3], [3, 0], [1, 0], [2, 1]] }]);
    const context = requireRecoveryValue(createRecoveryChartBoundaryNetworkRegistry(input));
    let reads = 0;
    const normal = context.normal;
    const result = augmentRecoveryChartBoundaryNetwork(input, {
      ...context, normal: (a, b, c) => { reads++; return normal(a, b, c); },
    });
    assert.equal(requireRecoveryValue(result), 0);
    const [a, b] = context.charts;
    assert.deepEqual(a!.sides[1].map((i) => a!.physicalKeys[i]), ["b", "p1", "p2", "p3", "c"]);
    assert.deepEqual(b!.sides[1].map((i) => b!.physicalKeys[i]), ["c", "p3", "p2", "p1", "b"]);
    assert.deepEqual(context.charts.map((chart) => chart.triangles.length), [5, 5]);
    assert.equal(reads, 4 + 2 * 6);
    assert.deepEqual(left.sides[1], [1, 2]);
  });

  test("refuses a private triangle with a repeated vertex and a collapsed source triangle", (): void => {
    const repeated = network([{ ...left, triangles: [[0, 1, 1], [0, 2, 3]] }]);
    const flat = network([{ ...left, verticesMm: [[0, 0, 0], [4, 0, 0], [8, 0, 0], [0, 4, 0]] }]);
    const cases: [IAutoMovieRecoveryChartBoundaryNetwork.IInput, RegExp][] = [
      [repeated, /triangle identities are invalid/u],
      [flat, /collapsed or unrepresentable/u],
    ];
    for (const [input, reason] of cases) {
      const context = requireRecoveryValue(createRecoveryChartBoundaryNetworkRegistry(input));
      const result = augmentRecoveryChartBoundaryNetwork(input, context);
      assert.ok(!result.success);
      assert.equal(result.value, null);
      assert.equal(result.errors[0]?.path, "$input.charts[0].triangles[0]");
      assert.match(result.errors[0]!.reason, reason);
    }
  });
});
