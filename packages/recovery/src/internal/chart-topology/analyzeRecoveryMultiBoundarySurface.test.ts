import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { analyzeRecoveryMultiBoundarySurface } from "./analyzeRecoveryMultiBoundarySurface";

describe("analyzeRecoveryMultiBoundarySurface", (): void => {
  function fail(reason: string): never {
    throw new Error(reason);
  }
  function edge(a: number, b: number): string {
    return a < b ? `${a}:${b}` : `${b}:${a}`;
  }
  const inputs: AutoMovieVector3Tuple[] = [
    [0, 0, 0],
    [4, 0, 0],
    [0, 3, 0],
  ];

  test("traces one boundary cycle of a 3-4-5 right triangle with its area", (): void => {
    const valid = analyzeRecoveryMultiBoundarySurface(inputs, [[0, 1, 2]], fail, edge);
    assert.deepStrictEqual(valid.cycles, [[0, 1, 2]], "multi-boundary cycle");
    // Half of the 4 by 3 millimetre legs.
    assert.ok(nclose(valid.areaMm2, 6), "six square millimetres");
  });

  test("refuses an outside or repeated face address at admission", (): void => {
    const invalid: [number, number, number][][] = [[[0, 1, 3]], [[0, 1, 1]]];
    for (const triangles of invalid)
      assert.throws(
        () => analyzeRecoveryMultiBoundarySurface(inputs, triangles, fail, edge),
        /triangle addresses are invalid/u,
      );
  });
});
