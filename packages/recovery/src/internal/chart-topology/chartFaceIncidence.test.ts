import type { IAutoMovieRecoveryInput } from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { measureRecoveryChartFace } from "./measureRecoveryChartFace";
import { prepareRecoveryMeshIncidence } from "./prepareRecoveryMeshIncidence";

describe("indexed chart faces", (): void => {
  const vertices: IAutoMovieRecoveryInput["verticesMm"] = [
    [1, 2, 3], [5, 2, 3], [1, 5, 3], [1, 2, 3],
  ];
  const triangles: IAutoMovieRecoveryInput["triangles"] = [[0, 1, 2], [3, 2, 1]];

  test("joins exact positional aliases while the unaliased mesh retains original vertex addresses", (): void => {
    const aliased = prepareRecoveryMeshIncidence({ triangles, exactCoordinateAliases: true }, vertices);
    assert.deepEqual([...aliased.canon], [0, 1, 2, 0]);
    assert.deepEqual(aliased.vertexFaces.get(0), new Set([0, 1]));
    assert.equal(aliased.vertexFaces.has(3), false);
    assert.deepEqual(aliased.faceEdges.get("0,2"), new Set([0, 1]));
    assert.equal(aliased.edgeKey(2, 0), "0,2");

    const separate = prepareRecoveryMeshIncidence({ triangles, exactCoordinateAliases: false }, vertices);
    assert.deepEqual([...separate.canon], [0, 1, 2, 3]);
    assert.deepEqual(separate.vertexFaces.get(0), new Set([0]));
    assert.deepEqual(separate.vertexFaces.get(3), new Set([1]));
    assert.deepEqual(separate.faceEdges.get("1,2"), new Set([0, 1]));
  });

  test("retains the signed normal of a face and distinguishes collapsed physical and repeated index inputs", (): void => {
    function refuse(reason: string): never {
      throw new Error(reason);
    }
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
