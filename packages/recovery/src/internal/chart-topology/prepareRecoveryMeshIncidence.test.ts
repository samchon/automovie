import type { IAutoMovieRecoveryInput } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareRecoveryMeshIncidence } from "./prepareRecoveryMeshIncidence";

describe("prepareRecoveryMeshIncidence", (): void => {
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

  test("gives every aliased edge and vertex both of its faces", (): void => {
    const aliased = prepareRecoveryMeshIncidence({ triangles, exactCoordinateAliases: true }, vertices);
    assert.deepEqual(
      [...aliased.faceEdges.entries()].map(([key, faces]): [string, number[]] => [key, [...faces]]),
      [
        ["0,1", [0, 1]],
        ["1,2", [0, 1]],
        ["0,2", [0, 1]],
      ],
    );
    assert.deepEqual(
      [0, 1, 2].map((vertex: number): number[] => [...aliased.vertexFaces.get(vertex)!]),
      [
        [0, 1],
        [0, 1],
        [0, 1],
      ],
    );
  });
});
