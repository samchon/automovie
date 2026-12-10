import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

import { splitMeshMorphRegions } from "./splitMeshMorphRegions";

/**
 * A flat strip of 6 columns by 2 rows: vertex `c + 6 r` at `(c, r, 0)`, quads
 * between columns `c` and `c + 1` as triangles `(c, c + 6, c + 1)` and
 * `(c + 1, c + 6, c + 7)`, each vertex weighted to `spine` by `c / 10`.
 */
function strip(targets: IAutoMovieMeshMorphTarget[]): IAutoMovieMesh {
  const positions: number[] = [];
  const boneIndices: number[] = [];
  const weights: number[] = [];
  for (let r: number = 0; r < 2; ++r)
    for (let c: number = 0; c < 6; ++c) {
      positions.push(c, r, 0);
      boneIndices.push(0, 1, 0, 0);
      weights.push(1 - c / 10, c / 10, 0, 0);
    }
  const indices: number[] = [];
  for (let c: number = 0; c < 5; ++c)
    indices.push(c, c + 6, c + 1, c + 1, c + 6, c + 7);
  return {
    positions,
    normals: null,
    uvs: positions.flatMap((_: number, i: number): number[] =>
      i % 3 === 0 ? [positions[i]! / 5, positions[i + 1]!] : [],
    ),
    indices,
    skin: { joints: ["hips", "spine"], boneIndices, weights },
    physicalVertices: {
      sources: [{ domain: "strip", id: 0 }],
      vertices: positions.flatMap((_: number, i: number): (number | null)[] =>
        i % 3 !== 0 ? [] : [i % 2 === 0 ? i / 3 : null],
      ),
    },
    targets,
  };
}

/** Each vertex of a piece as its source vertex, found by rest position. */
function sourcesOf(piece: IAutoMovieMesh): number[] {
  const sources: number[] = [];
  for (let k: number = 0; k < piece.positions.length; k += 3)
    sources.push(piece.positions[k]! + 6 * piece.positions[k + 1]!);
  return sources;
}

describe("splitMeshMorphRegions", (): void => {
  test("returns a mesh unsplit without targets or when one piece holds every triangle", (): void => {
    const bare: IAutoMovieMesh = strip([]);
    assert.deepEqual(splitMeshMorphRegions(bare), [bare]);
    const everywhere: IAutoMovieMesh = strip([
      { name: "all", positions: Array(36).fill(1), normals: null },
    ]);
    assert.strictEqual(splitMeshMorphRegions(everywhere)[0], everywhere);
    assert.equal(splitMeshMorphRegions(everywhere).length, 1);
  });

  test("puts each disjoint region's triangles in its own piece after the static piece", (): void => {
    const dense: number[] = Array(36).fill(0);
    dense[3 * 11 + 2] = 0.5;
    const mesh: IAutoMovieMesh = strip([
      { name: "a", indices: [0], positions: [0, 0, 0.25], normals: null },
      { name: "b", positions: dense, normals: null },
    ]);
    const pieces: IAutoMovieMesh[] = splitMeshMorphRegions(mesh);
    assert.deepEqual(
      pieces.map((piece: IAutoMovieMesh): number => piece.indices!.length / 3),
      [8, 1, 1],
    );
    assert.deepEqual(pieces.map(sourcesOf).slice(1), [
      [0, 6, 1],
      [5, 10, 11],
    ]);
    assert.equal(pieces[0]!.targets, undefined);
    assert.deepEqual(pieces[1]!.targets, [
      { name: "a", positions: [0, 0, 0.25, 0, 0, 0, 0, 0, 0], normals: null },
    ]);
    assert.deepEqual(pieces[2]!.targets, [
      { name: "b", positions: [0, 0, 0, 0, 0, 0, 0, 0, 0.5], normals: null },
    ]);
  });

  test("copies every vertex attribute whole, with the whole mesh's normals at piece borders", (): void => {
    const mesh: IAutoMovieMesh = strip([
      { name: "a", indices: [0], positions: [0, 0, 0.25], normals: null },
    ]);
    const pieces: IAutoMovieMesh[] = splitMeshMorphRegions(mesh);
    assert.equal(pieces.length, 2);
    for (const piece of pieces)
      sourcesOf(piece).forEach((v: number, k: number): void => {
        assert.deepEqual(piece.uvs!.slice(2 * k, 2 * k + 2), mesh.uvs!.slice(2 * v, 2 * v + 2));
        assert.deepEqual(
          piece.skin!.weights.slice(4 * k, 4 * k + 4),
          mesh.skin!.weights.slice(4 * v, 4 * v + 4),
        );
        assert.deepEqual(
          piece.skin!.boneIndices.slice(4 * k, 4 * k + 4),
          mesh.skin!.boneIndices.slice(4 * v, 4 * v + 4),
        );
        assert.equal(piece.physicalVertices!.vertices[k], mesh.physicalVertices!.vertices[v]);
        // Every triangle of the flat strip faces -z, so each vertex does.
        assert.deepEqual(piece.normals!.slice(3 * k, 3 * k + 3), [0, 0, -1]);
      });
    assert.strictEqual(pieces[1]!.physicalVertices!.sources, mesh.physicalVertices!.sources);
    assert.strictEqual(pieces[1]!.skin!.joints, mesh.skin!.joints);
  });

  test("joins two targets whose supports share a triangle into one region", (): void => {
    const pieces: IAutoMovieMesh[] = splitMeshMorphRegions(
      strip([
        { name: "c", indices: [2], positions: [0, 0, 1], normals: null },
        { name: "d", indices: [7], positions: [0, 0, 1], normals: [0, 1, 0] },
      ]),
    );
    assert.equal(pieces.length, 2);
    assert.deepEqual(
      pieces[1]!.targets!.map((target: IAutoMovieMeshMorphTarget): string => target.name),
      ["c", "d"],
    );
    const sources: number[] = sourcesOf(pieces[1]!);
    assert.deepEqual([...sources].sort((x: number, y: number): number => x - y), [1, 2, 3, 6, 7, 8]);
    const d: IAutoMovieMeshMorphTarget = pieces[1]!.targets![1]!;
    const at: number = sources.indexOf(7);
    assert.deepEqual(d.normals!.slice(3 * at, 3 * at + 3), [0, 1, 0]);
    assert.equal(d.normals!.filter((value: number): boolean => value !== 0).length, 1);
  });
});
