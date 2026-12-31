import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRecoveryInput } from "../contracts";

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

    // Disabled aliasing reads zero vertex coordinates through the same proxy.
    vertexReads = 0;
    triangleReads = 0;
    const separate = prepareRecoveryMeshIncidence(
      { triangles: countedTriangles, exactCoordinateAliases: false },
      countedVertices,
    );
    assert.deepEqual([...separate.canon], [0, 1, 2, 3]);
    assert.equal(separate.aliases.size, 0);
    assert.equal(vertexReads, 0);
    assert.equal(triangleReads, rawTriangles.length);

    // N=8 and 2N=16 scaling across aliased, distinct, and 1-ULP-distinct coordinates with exact face membership.
    for (const count of [8, 16]) {
      const verts: [number, number, number][] = [];
      const tris: [number, number, number][] = [];
      for (let i: number = 0; i < count; ++i) {
        const base: number = verts.length;
        const x: number = i + 1;
        // Vertex base+0 and base+3 share exact coordinates (with -0/+0 sign flip);
        // vertex base+4 differs by exactly 1 ULP in x and must NOT alias.
        verts.push(
          [x, -0, 0],
          [x + 0.5, 1, 0],
          [x, 1, 1],
          [x, 0, -0],
          [x + Number.EPSILON * x, 0, 0],
        );
        tris.push([base, base + 1, base + 2], [base + 3, base + 2, base + 1], [base + 4, base + 1, base + 2]);
      }
      let vReads: number = 0;
      let tReads: number = 0;
      const proxiedV = new Proxy(verts, {
        get(target, prop, receiver): unknown {
          if (typeof prop === "string" && /^\d+$/u.test(prop)) ++vReads;
          return Reflect.get(target, prop, receiver);
        },
      });
      const proxiedT = new Proxy(tris, {
        get(target, prop, receiver): unknown {
          if (typeof prop === "string" && /^\d+$/u.test(prop)) ++tReads;
          return Reflect.get(target, prop, receiver);
        },
      });
      const resAliased = prepareRecoveryMeshIncidence(
        { triangles: proxiedT, exactCoordinateAliases: true },
        proxiedV,
      );
      assert.equal(vReads, verts.length);
      assert.equal(tReads, tris.length);
      // 5 vertices per group with 1 exact alias collapse into 4 unique canonical coordinate keys.
      assert.equal(resAliased.aliases.size, 4 * count);
      for (let i: number = 0; i < count; ++i) {
        const base: number = i * 5;
        assert.equal(resAliased.canon[base + 3], base);
        assert.equal(resAliased.canon[base + 4], base + 4);
        assert.deepEqual(resAliased.vertexFaces.get(base), new Set([i * 3, i * 3 + 1]));
        assert.deepEqual(resAliased.vertexFaces.get(base + 4), new Set([i * 3 + 2]));
      }
      vReads = 0;
      tReads = 0;
      const resDisabled = prepareRecoveryMeshIncidence(
        { triangles: proxiedT, exactCoordinateAliases: false },
        proxiedV,
      );
      assert.equal(vReads, 0);
      assert.equal(tReads, tris.length);
      assert.equal(resDisabled.aliases.size, 0);
    }
  });
});
