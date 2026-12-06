import type { IAutoMovieRecoveryChartBoundaryNetwork } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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
    const context = createRecoveryChartBoundaryNetworkRegistry(input);
    assert.equal(augmentRecoveryChartBoundaryNetwork(input, context), 0);
    assert.deepEqual(context.charts.map((chart): number => chart.verticesMm.length), [4, 4]);
  });

  test("refuses a private triangle with a repeated vertex and a collapsed source triangle", (): void => {
    const repeated = network([{ ...left, triangles: [[0, 1, 1], [0, 2, 3]] }]);
    assert.throws(() => augmentRecoveryChartBoundaryNetwork(repeated, createRecoveryChartBoundaryNetworkRegistry(repeated)), /triangle identities are invalid/u);
    const flat = network([{ ...left, verticesMm: [[0, 0, 0], [4, 0, 0], [8, 0, 0], [0, 4, 0]] }]);
    assert.throws(() => augmentRecoveryChartBoundaryNetwork(flat, createRecoveryChartBoundaryNetworkRegistry(flat)), /collapsed or unrepresentable/u);
  });
});
