import type { IAutoMovieRecoveryChartBoundaryNetwork } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createRecoveryChartBoundary } from "./createRecoveryChartBoundary";
import { createRecoveryChartBoundaryNetworkRegistry } from "./createRecoveryChartBoundaryNetworkRegistry";

describe("createRecoveryChartBoundaryNetworkRegistry", (): void => {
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

  test("registers each physical key once with its observed point", (): void => {
    const context = createRecoveryChartBoundaryNetworkRegistry(network());
    assert.deepEqual([...context.points.keys()].sort(), ["a", "b", "c", "d", "e", "f"]);
    assert.deepEqual(context.points.get("c"), [4, 4, 0]);
    assert.equal(context.maximumPointChange, 0);
    assert.equal(context.pair("c", "b"), context.pair("b", "c"));
  });

  test("refuses a key observed at two points, an unnamed key and a reversed side path", (): void => {
    const moved: IAutoMovieRecoveryChartBoundaryNetwork.IInputChart = { ...right, verticesMm: [[4, 0, 0], [8, 0, 0], [8, 4, 0], [4, 5, 0]] };
    assert.throws(() => createRecoveryChartBoundaryNetworkRegistry(network([left, moved])), /conflicting points/u);
    assert.throws(
      () => createRecoveryChartBoundaryNetworkRegistry(network([{ ...left, physicalKeys: ["a", "", "c", "d"] }])),
      /must be named/u,
    );
    assert.throws(
      () => createRecoveryChartBoundaryNetworkRegistry(network([{ ...left, sides: [[0, 1], [1, 2], [3, 2], [0, 9]] }])),
      /ordered point path/u,
    );
  });
});
