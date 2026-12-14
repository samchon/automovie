import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";
import type {
  IAutoMovieImplicitRegion,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

import { applyExpressionMorphTargets } from "../skeletal-pose/applyExpressionMorphTargets";
import { applyMorphWeights } from "../skeletal-pose/applyMorphWeights";
import { buildGeometry } from "./buildGeometry";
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
      sources: Array.from(
        { length: positions.length / 3 },
        (_: unknown, id: number): { domain: string; id: number } => ({
          domain: "strip",
          id,
        }),
      ),
      vertices: positions.flatMap((_: number, i: number): (number | null)[] =>
        i % 3 !== 0 ? [] : [i % 2 === 0 ? i / 3 : null],
      ),
    },
    targets,
  };
}

/** Only vertex zero at the near end of the strip can be projected. */
function contactStrip(targets: IAutoMovieMeshMorphTarget[]): IAutoMovieMesh {
  const mesh: IAutoMovieMesh = strip(targets);
  mesh.contact = {
    regions: [0, 1].map(
      (x: number): IAutoMovieImplicitRegion => ({
        centres: [x, 0, 0],
        alphas: [0],
        betas: [0, 0, 0],
        bounds: [x - 1, -1, -1, x + 1, 1, 1],
        radius: 1,
      }),
    ),
    carriers: ["hips", "spine"],
    vertexRegions: Array.from(
      { length: 12 },
      (_: unknown, i: number): number => (i === 0 ? 0 : -1),
    ),
    pairs: [[0, 1]],
    clearance: 0,
  };
  return mesh;
}

/** Each vertex of a piece as its source vertex, found by rest position. */
function sourcesOf(piece: IAutoMovieMesh): number[] {
  const sources: number[] = [];
  for (let k: number = 0; k < piece.positions.length; k += 3)
    sources.push(piece.positions[k]! + 6 * piece.positions[k + 1]!);
  return sources;
}

/** Read the target as the draw consumes it, in piece order. */
function drawn(
  piece: IAutoMovieMesh,
  channel: "position" | "normal",
  index: number,
): number[] {
  const built = buildGeometry({
    type: "mesh",
    mesh: piece,
  });
  assert.ok(built.success);
  const geometry: THREE.BufferGeometry = built.value;
  try {
    return Array.from(geometry.morphAttributes[channel]![index]!.array);
  } finally {
    geometry.dispose();
  }
}

describe("splitMeshMorphRegions", (): void => {
  /**
   * @evidence contracts/development/common.md#meaningful-documentation Disjoint sparse targets split into independent draw pieces.
   * @evidence contracts/development/testing.md#behavioral-verification Count reads of the first target while increasing the number of unrelated triangles. Inspect each piece's drawn displacement.
   * @evidence contracts/development/testing.md#independent-expectations No triangle shares a corner. The first target belongs to the first triangle alone, so adding independent targets cannot require rereading it.
   */
  test("adding sparse regions does not rescan unrelated targets", (): void => {
    function reads(count: number): number {
      const first: IAutoMovieMeshMorphTarget = {
        name: "0", indices: [0], positions: [0, 0, 1], normals: null,
      };
      let visits: number = 0;
      class Targets extends Array<IAutoMovieMeshMorphTarget> {
        get 0(): IAutoMovieMeshMorphTarget {
          ++visits;
          return first;
        }
      }
      const targets: Targets = new Targets(count);
      const positions: number[] = [];
      const indices: number[] = [];
      for (let i: number = 0; i < count; ++i) {
        positions.push(2 * i, 0, 0, 2 * i + 1, 0, 0, 2 * i, 1, 0);
        indices.push(3 * i, 3 * i + 1, 3 * i + 2);
        if (i !== 0)
          targets[i] = {
            name: String(i), indices: [3 * i], positions: [0, 0, i + 1], normals: null,
          };
      }
      const pieces: IAutoMovieMesh[] = splitMeshMorphRegions({
        positions, indices, targets, normals: null, uvs: null, skin: null,
      });
      assert.equal(pieces.length, count);
      for (const [i, piece] of pieces.entries()) {
        assert.equal(piece.targets!.length, 1);
        assert.deepEqual(drawn(piece, "position", 0), [0, 0, i + 1, 0, 0, 0, 0, 0, 0]);
      }
      return visits;
    }
    assert.equal(reads(32), reads(4));
  });

  /**
   * @evidence contracts/development/common.md#meaningful-documentation A sparse face shape should acquire its dense buffer only once at upload.
   * @evidence contracts/development/testing.md#behavioral-verification Two targets share a region through a common triangle. Splitting remaps each sparse vertex without allocating regional copies of its deltas.
   * @evidence contracts/development/testing.md#independent-expectations The two source indices must stay ordered even when the strip visits vertex seven before vertex two. The renderer borrows both triples until upload.
   */
  test("keeps sparse position and normal triples shared until upload", (): void => {
    const source: IAutoMovieMeshMorphTarget = {
      name: "normal",
      indices: [2, 7],
      positions: [0, 1, 0, 0, 0, 1],
      normals: [1, 0, 0, 0, 1, 0],
    };
    const piece: IAutoMovieMesh = splitMeshMorphRegions(
      strip([
        { name: "position", indices: [2], positions: [0, 0, 1], normals: null },
        source,
      ]),
    )[1]!;
    const target: IAutoMovieMeshMorphTarget = piece.targets![1]!;
    const sources: number[] = sourcesOf(piece);
    assert.deepEqual(target.indices, [sources.indexOf(2), sources.indexOf(7)]);
    assert.ok(sources.indexOf(2) < sources.indexOf(7));
    assert.strictEqual(target.positions, source.positions);
    assert.strictEqual(target.normals, source.normals);
  });

  /**
   * @evidence contracts/development/common.md#meaningful-documentation A shape spanning a contact boundary keeps the displacement on both sides.
   * @evidence contracts/development/testing.md#behavioral-verification Split the strip into a static section and two end triangles. Only source vertex zero can be projected.
   * @evidence contracts/development/testing.md#independent-expectations The original end vertices move in opposite directions. The other corners in each drawn triangle have zero displacement.
   */
  test("preserves a shape that spans the contact boundary", (): void => {
    const mesh: IAutoMovieMesh = contactStrip([
      {
        name: "ends",
        indices: [0, 11],
        positions: [0, 0, 1, 0, 0, -1],
        normals: null,
      },
    ]);
    const pieces: IAutoMovieMesh[] = splitMeshMorphRegions(mesh);
    assert.equal(pieces.length, 3);
    for (const piece of pieces.slice(1)) {
      const source: number[] = sourcesOf(piece);
      const expected: number[] = source.flatMap((v: number): number[] => [
        0,
        0,
        v === 0 ? 1 : v === 11 ? -1 : 0,
      ]);
      assert.deepEqual(drawn(piece, "position", 0), expected);
      assert.equal(piece.targets![0]!.indices?.length, 1);
    }
  });

  /**
   * @evidence contracts/development/common.md#meaningful-documentation A contact split drops unsupported texture layers without changing the sampled shape.
   * @evidence contracts/development/testing.md#behavioral-verification Play source-order weights and named expressions through actual Three meshes, including a shorter second motion sample.
   * @evidence contracts/development/testing.md#independent-expectations At the far corner the second and third channels sum to −0.5 + 3 × 0.25. The first channel only turns a normal at the near corner.
   */
  test("keeps source indices when a piece omits the first or last layer", (): void => {
    const mesh: IAutoMovieMesh = contactStrip([
      { name: "near", indices: [0], positions: [0, 0, 0], normals: [1, 0, 0] },
      { name: "ends", indices: [0, 11], positions: [0, 0, 1, 0, 0, -1], normals: null },
      { name: "far", indices: [11], positions: [0, 0, 3], normals: null },
    ]);
    const pieces: IAutoMovieMesh[] = splitMeshMorphRegions(mesh);
    assert.equal(pieces.length, 3);
    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const point: THREE.Vector3 = new THREE.Vector3();
    try {
      for (const piece of pieces.slice(1)) {
        const source: number[] = sourcesOf(piece);
        const built = buildGeometry({ type: "mesh", mesh: piece });
        assert.ok(built.success);
        const geometry: THREE.BufferGeometry = built.value;
        try {
          const drawn: THREE.Mesh = new THREE.Mesh(geometry, material);
          function check(near: number, far: number): void {
            for (const [local, v] of source.entries()) {
              drawn.getVertexPosition(local, point);
              const expected: number = v === 0 ? near : v === 11 ? far : 0;
              assert.ok(Math.abs(point.z - expected) < 1e-7, `corner ${v} at ${point.z}, expected ${expected}`);
            }
          }
          applyMorphWeights(drawn, [1, 0.5, 0.25]);
          check(0.5, 0.25);
          applyMorphWeights(drawn, [0, 0.25]);
          check(0.25, 0.5);
          applyExpressionMorphTargets(drawn, new Map([["ends", 1], ["far", 0]]));
          check(1, -1);
          assert.equal(geometry.morphAttributes.position!.length, 2);
          if (source.includes(0)) {
            const normal: number = geometry.morphAttributes.normal![0]!.getX(source.indexOf(0));
            assert.ok(Math.abs(normal - 1) < 1e-7);
          } else assert.equal(geometry.morphAttributes.normal, undefined);
        } finally {
          geometry.dispose();
        }
      }
    } finally {
      material.dispose();
    }
  });

  /**
   * @evidence contracts/development/common.md#meaningful-documentation Attribute copies on either side of a contact split share the same sparse deltas.
   * @evidence contracts/development/testing.md#behavioral-verification Upload a shape with progressively larger offsets at four corners. Read the generated position and normal layers in both draws.
   * @evidence contracts/development/testing.md#independent-expectations The contact triangle contains corners zero and six from the shape, skipping the intervening offset at four. The next triangle contains six again. Missing entries have zero displacement.
   */
  test("keeps sparse triples aligned across gaps and a shared corner", (): void => {
    const pieces: IAutoMovieMesh[] = splitMeshMorphRegions(contactStrip([{
      name: "bend",
      indices: [0, 4, 6, 11],
      positions: [0, 0, 1, 0, 0, 2, 0, 0, 3, 0, 0, 4],
      normals: [0.1, 0, 0, 0.2, 0, 0, 0.3, 0, 0, 0.4, 0, 0],
    }]));
    let seam: number = 0;
    for (const piece of pieces) {
      if (!piece.targets) continue;
      const built = buildGeometry({ type: "mesh", mesh: piece });
      assert.ok(built.success);
      const geometry: THREE.BufferGeometry = built.value;
      try {
        for (const [i, vertex] of sourcesOf(piece).entries()) {
          const z: number = vertex === 0 ? 1 : vertex === 4 ? 2 : vertex === 6 ? 3 : vertex === 11 ? 4 : 0;
          if (vertex === 6) ++seam;
          assert.ok(Math.abs(geometry.morphAttributes.position![0]!.getZ(i) - z) < 1e-7);
          assert.ok(Math.abs(geometry.morphAttributes.normal![0]!.getX(i) - z / 10) < 1e-7);
        }
      } finally {
        geometry.dispose();
      }
    }
    assert.equal(seam, 2);
  });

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
    // Reconstruct the original corners, independent of piece vertex storage.
    assert.deepEqual(
      pieces.slice(1).map((piece: IAutoMovieMesh): number[] => {
        const source: number[] = sourcesOf(piece);
        return piece.indices!.map((i: number): number => source[i]!);
      }),
      [
        [0, 6, 1],
        [5, 10, 11],
      ],
    );
    assert.equal(pieces[0]!.targets, undefined);
    assert.equal(pieces[1]!.targets![0]!.name, "a");
    assert.equal(pieces[2]!.targets![0]!.name, "b");
    assert.equal(pieces[1]!.targets![0]!.normals, null);
    assert.equal(pieces[2]!.targets![0]!.normals, null);
    const built = buildGeometry({ type: "mesh", mesh: pieces[2]! });
    assert.ok(built.success);
    const geometry: THREE.BufferGeometry = built.value;
    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    try {
      const right: THREE.Mesh = new THREE.Mesh(geometry, material);
      const point: THREE.Vector3 = new THREE.Vector3();
      const corner: number = sourcesOf(pieces[2]!).indexOf(11);
      // Only the second source channel moves this end. A short sample
      // omitting that channel must preserve its previous value.
      applyMorphWeights(right, [0, 0.5]);
      right.getVertexPosition(corner, point);
      assert.ok(Math.abs(point.z - 0.25) < 1e-7);
      applyMorphWeights(right, [1]);
      right.getVertexPosition(corner, point);
      assert.ok(Math.abs(point.z - 0.25) < 1e-7);
    } finally {
      geometry.dispose();
      material.dispose();
    }
    assert.deepEqual(
      drawn(pieces[1]!, "position", 0),
      [0, 0, 0.25, 0, 0, 0, 0, 0, 0],
    );
    assert.deepEqual(
      drawn(pieces[2]!, "position", 0),
      [0, 0, 0, 0, 0, 0, 0, 0, 0.5],
    );
  });

  test("copies every vertex attribute whole, with the whole mesh's normals at piece borders", (): void => {
    const mesh: IAutoMovieMesh = strip([
      { name: "a", indices: [0], positions: [0, 0, 0.25], normals: null },
    ]);
    const pieces: IAutoMovieMesh[] = splitMeshMorphRegions(mesh);
    assert.equal(pieces.length, 2);
    for (const piece of pieces)
      sourcesOf(piece).forEach((v: number, k: number): void => {
        assert.deepEqual(
          piece.uvs!.slice(2 * k, 2 * k + 2),
          mesh.uvs!.slice(2 * v, 2 * v + 2),
        );
        assert.deepEqual(
          piece.skin!.weights.slice(4 * k, 4 * k + 4),
          mesh.skin!.weights.slice(4 * v, 4 * v + 4),
        );
        assert.deepEqual(
          piece.skin!.boneIndices.slice(4 * k, 4 * k + 4),
          mesh.skin!.boneIndices.slice(4 * v, 4 * v + 4),
        );
        assert.equal(
          piece.physicalVertices!.vertices[k],
          mesh.physicalVertices!.vertices[v],
        );
        // Every triangle of the flat strip faces -z, so each vertex does.
        assert.deepEqual(piece.normals!.slice(3 * k, 3 * k + 3), [0, 0, -1]);
      });
    assert.strictEqual(
      pieces[1]!.physicalVertices!.sources,
      mesh.physicalVertices!.sources,
    );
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
      pieces[1]!.targets!.map(
        (target: IAutoMovieMeshMorphTarget): string => target.name,
      ),
      ["c", "d"],
    );
    const sources: number[] = sourcesOf(pieces[1]!);
    assert.deepEqual(
      [...sources].sort((x: number, y: number): number => x - y),
      [1, 2, 3, 6, 7, 8],
    );
    const normals: number[] = drawn(pieces[1]!, "normal", 1);
    const at: number = sources.indexOf(7);
    assert.deepEqual(normals.slice(3 * at, 3 * at + 3), [0, 1, 0]);
    assert.equal(
      normals.filter((value: number): boolean => value !== 0).length,
      1,
    );
  });
});
