import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRecoveryEventRegion } from "@automovie/interface";

import { keyRecoveryMeshEdge } from "../mesh-topology/keyRecoveryMeshEdge";
import { createRecoveryEventRegionSource } from "./createRecoveryEventRegionSource";

describe("createRecoveryEventRegionSource", (): void => {
  // Two right triangles hinged at a right angle on the edge (0,0,0)-(0,4,0),
  // consistently oriented, with heights measured along +y.
  const source: IAutoMovieRecoveryEventRegion.ISource = {
    verticesMm: [[0, 0, 0], [0, 4, 0], [4, 0, 0], [0, 0, 4]],
    triangles: [[0, 2, 1], [0, 1, 3]],
    canon: Int32Array.of(0, 1, 2, 3),
    heights: [0, 4, 0, 0],
    incidence: "raw",
  };

  test("keeps the first occurrence on a crowded edge, in either winding", () => {
    for (const count of [32, 64]) {
      const input: IAutoMovieRecoveryEventRegion.ISource = {
        ...source,
        verticesMm: [[0, 0, 0], [0, 1, 0], ...Array.from({ length: count },
          (_, i): [number, number, number] => [1, 0, i])],
        triangles: [...Array.from({ length: count }, (_, i): [number, number, number] => [0, 1, i + 2]),
          [2, 1, 0], [count + 1, 0, 1], [1, 2, 0]],
        canon: Int32Array.from({ length: count + 2 }, (_, i) => i),
        heights: [0, 1, ...new Array<number>(count).fill(0)],
      };
      const result = createRecoveryEventRegionSource(input);
      assert.deepEqual([...result.duplicate], [0, count, count - 1, count + 1, count + 2]);
      assert.equal(result.sourceEdges.get(keyRecoveryMeshEdge(0, 1)), count + 3);
      assert.ok(result.ranks.every((rank) => rank === 2));
    }
  });

  test("ranks full-rank faces and counts the hinge as the only shared source edge", (): void => {
    const prepared = createRecoveryEventRegionSource(source);
    assert.equal(prepared.size, 4);
    assert.deepEqual([...prepared.ranks], [2, 2]);
    assert.deepEqual([...prepared.duplicate, ...prepared.collapsed], []);
    assert.equal(prepared.sourceEdges.get(keyRecoveryMeshEdge(1, 0)), 2);
    assert.equal([...prepared.sourceEdges.values()].filter((uses: number): boolean => uses === 1).length, 4);
    assert.equal(prepared.pair(3, 1), prepared.pair(1, 3));
  });

  test("ranks collinear and repeated-address faces exactly and flags duplicates", (): void => {
    const prepared = createRecoveryEventRegionSource({
      ...source,
      verticesMm: [[0, 0, 0], [0, 4, 0], [0, 2, 0], [0, 0, 4]],
      triangles: [[0, 2, 1], [0, 1, 1], [0, 1, 3], [3, 1, 0]],
    });
    // A collinear face spans a line (rank 1); a face with a repeated address collapses.
    assert.deepEqual([...prepared.ranks], [1, 1, 2, 2]);
    assert.deepEqual([...prepared.collapsed], [1]);
    assert.deepEqual([...prepared.duplicate].sort(), [2, 3]);
  });

  test("tells faces apart that share their two lowest vertices", (): void => {
    const prepared = createRecoveryEventRegionSource({
      ...source,
      verticesMm: [...source.verticesMm, [0, 0, -4]],
      heights: [...source.heights, 0],
      canon: Int32Array.of(0, 1, 2, 3, 4),
      triangles: [[0, 2, 1], [0, 1, 3], [1, 0, 4], [3, 0, 1], [2, 1, 0]],
    });
    assert.deepEqual([...prepared.duplicate].sort(), [0, 1, 3, 4]);
    assert.equal(prepared.sourceEdges.get(keyRecoveryMeshEdge(0, 1)), 5);
  });

  test("addresses canonical aliases only under canonical incidence", (): void => {
    const welded: IAutoMovieRecoveryEventRegion.ISource = {
      ...source,
      verticesMm: [...source.verticesMm, [0, 0, 0]],
      heights: [...source.heights, 0],
      canon: Int32Array.of(0, 1, 2, 3, 0),
    };
    assert.equal(createRecoveryEventRegionSource(welded).address(4), 4);
    assert.equal(createRecoveryEventRegionSource({ ...welded, incidence: "canonical" }).address(4), 0);
  });

  test("refuses misaligned rows, a non-root canonical address and an alias that moves", (): void => {
    assert.throws(() => createRecoveryEventRegionSource({ ...source, heights: [0, 4, 0] }), /aligned nonempty private source/u);
    assert.throws(
      () => createRecoveryEventRegionSource({ ...source, canon: Int32Array.of(1, 2, 2, 3) }),
      /canonical addresses must align/u,
    );
    assert.throws(
      () => createRecoveryEventRegionSource({ ...source, canon: Int32Array.of(0, 1, 0, 3), incidence: "canonical" }),
      /preserve exact positions and scalar heights/u,
    );
    assert.throws(
      () => createRecoveryEventRegionSource({ ...source, triangles: [[0, 2, 4]] }),
      /valid original vertex addresses/u,
    );
  });
});
