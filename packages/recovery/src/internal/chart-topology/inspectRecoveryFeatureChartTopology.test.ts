import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { inspectRecoveryFeatureChartTopology } from "./inspectRecoveryFeatureChartTopology";

describe("inspectRecoveryFeatureChartTopology", (): void => {
  function fail(reason: string): never {
    throw new Error(reason);
  }
  function edge(a: number, b: number): string {
    return a < b ? `${a}:${b}` : `${b}:${a}`;
  }
  const feature = inspectRecoveryFeatureChartTopology(fail, edge);
  const inputs: AutoMovieVector3Tuple[] = [
    [0, 0, 0],
    [4, 0, 0],
    [0, 3, 0],
  ];

  test("reports the cycle, area and counter-clockwise normal of a 3-4-5 right triangle", (): void => {
    const valid = feature(inputs, [[0, 1, 2]]);
    assert.deepStrictEqual(valid.cycles, [[0, 1, 2]], "feature cycle");
    assert.ok(
      nclose(valid.areas[0], 6) && nclose(valid.normals[0][2], 1),
      "six square millimetres with positive z winding",
    );
  });

  test("refuses an outside or repeated face address at admission", (): void => {
    const invalid: [number, number, number][][] = [[[0, 1, 3]], [[0, 1, 1]]];
    for (const triangles of invalid)
      assert.throws(() => feature(inputs, triangles), /triangle addresses are invalid/u);
  });
});
