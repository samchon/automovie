import type { IAutoMovieRecoveryInput } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { measureRecoveryChartFace } from "./measureRecoveryChartFace";

describe("measureRecoveryChartFace", (): void => {
  const vertices: IAutoMovieRecoveryInput["verticesMm"] = [
    [1, 2, 3], [5, 2, 3], [1, 5, 3], [1, 2, 3],
  ];

  function refuse(reason: string): never {
    throw new Error(reason);
  }

  test("retains the signed normal of a face and distinguishes collapsed physical and repeated index inputs", (): void => {
    assert.deepEqual(measureRecoveryChartFace(vertices, [0, 1, 2], refuse, "collapsed"), {
      normal: [0, 0, 12], length: 12, areaMm2: 6,
    });
    assert.deepEqual(measureRecoveryChartFace(vertices, [0, 2, 1], refuse, "collapsed"), {
      normal: [0, 0, -12], length: 12, areaMm2: 6,
    });
    assert.throws(() => measureRecoveryChartFace(vertices, [0, 2, 3], refuse, "collapsed"), /collapsed/u);
    assert.throws(() => measureRecoveryChartFace(vertices, [0, 2, 2], refuse, "collapsed"), /addresses are invalid/u);
  });
});
