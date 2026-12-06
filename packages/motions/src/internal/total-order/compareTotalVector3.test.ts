import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { compareTotalVector3 } from "./compareTotalVector3";

describe("compareTotalVector3", () => {
  const v = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });

  test("orders by x, then y, then z", () => {
    // x decides over a greater y and z; y decides over a greater z.
    assert.equal(compareTotalVector3(v(0, 9, 9), v(1, 0, 0)), -1);
    assert.equal(compareTotalVector3(v(1, 0, 9), v(1, 1, 0)), -1);
    assert.equal(compareTotalVector3(v(1, 1, 0), v(1, 1, 1)), -1);
    assert.equal(compareTotalVector3(v(1, 1, 1), v(1, 1, 1)), 0);
  });

  test("tells a mirrored zero component apart, negative first", () => {
    assert.deepStrictEqual(
      [compareTotalVector3(v(-0, 1, 2), v(0, 1, 2)), compareTotalVector3(v(0, 1, 2), v(-0, 1, 2))],
      [-1, 1],
    );
  });

  test("reverses when the two are exchanged", () => {
    const pairs: readonly (readonly [IAutoMovieVector3, IAutoMovieVector3])[] = [
      [v(-1, 0, 0), v(1, 0, 0)],
      [v(0, -0, 0), v(0, 0, 0)],
      [v(0, 0, -2), v(0, 0, -1)],
    ];
    for (const [a, b] of pairs)
      assert.deepStrictEqual([compareTotalVector3(a, b), compareTotalVector3(b, a)], [-1, 1]);
  });
});
