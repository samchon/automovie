import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRecoveryInput } from "@automovie/interface";

import { keyRecoveryMeshEdge } from "../mesh-topology/keyRecoveryMeshEdge";
import { readRecoveryMeshEdge } from "../mesh-topology/readRecoveryMeshEdge";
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
    assert.deepEqual(aliased.faceEdges.get(keyRecoveryMeshEdge(0, 2)), new Set([0, 1]));
    assert.equal(aliased.edgeKey(2, 0), keyRecoveryMeshEdge(0, 2));

    const separate = prepareRecoveryMeshIncidence({ triangles, exactCoordinateAliases: false }, vertices);
    assert.deepEqual([...separate.canon], [0, 1, 2, 3]);
    assert.deepEqual(separate.vertexFaces.get(0), new Set([0]));
    assert.deepEqual(separate.vertexFaces.get(3), new Set([1]));
    assert.deepEqual(separate.faceEdges.get(keyRecoveryMeshEdge(1, 2)), new Set([0, 1]));
  });

  test("gives every aliased edge and vertex both of its faces", (): void => {
    const aliased = prepareRecoveryMeshIncidence({ triangles, exactCoordinateAliases: true }, vertices);
    assert.deepEqual(
      [...aliased.faceEdges.entries()].map(([key, faces]): [number[], number[]] => [readRecoveryMeshEdge(key), [...faces]]),
      [
        [[0, 1], [0, 1]],
        [[1, 2], [0, 1]],
        [[0, 2], [0, 1]],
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

  test("aliases signed -0 and +0 coordinates identically in a single O(V + T) pass into dense Int32Array canon", (): void => {
    const rawVertices: [number, number, number][] = [
      [-0, 0, -0],
      [1, -0, 0],
      [0, 1, -0],
      [0, -0, 0],
    ];
    const rawTriangles: [number, number, number][] = [
      [0, 1, 2],
      [3, 2, 1],
    ];
    let vertexReads: number = 0;
    let triangleReads: number = 0;
    const countedVertices: [number, number, number][] = new Proxy(rawVertices, {
      get(target: [number, number, number][], prop: string | symbol, receiver: unknown): unknown {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) ++vertexReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    const countedTriangles: [number, number, number][] = new Proxy(rawTriangles, {
      get(target: [number, number, number][], prop: string | symbol, receiver: unknown): unknown {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) ++triangleReads;
        return Reflect.get(target, prop, receiver);
      },
    });

    const aliased = prepareRecoveryMeshIncidence(
      { triangles: countedTriangles, exactCoordinateAliases: true },
      countedVertices,
    );
    assert.ok(aliased.canon instanceof Int32Array);
    assert.deepEqual([...aliased.canon], [0, 1, 2, 0]);
    assert.deepEqual(aliased.vertexFaces.get(0), new Set([0, 1]));
    assert.equal(aliased.vertexFaces.has(3), false);
    // Single-pass work-count guard: each vertex and each triangle visited once.
    assert.equal(vertexReads, rawVertices.length);
    assert.equal(triangleReads, rawTriangles.length);

    const separate = prepareRecoveryMeshIncidence(
      { triangles: rawTriangles, exactCoordinateAliases: false },
      rawVertices,
    );
    assert.deepEqual([...separate.canon], [0, 1, 2, 3]);
    assert.equal(separate.aliases.size, 0);
  });
});
