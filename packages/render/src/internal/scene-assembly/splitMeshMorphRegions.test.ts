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
import { evaluateSparseMorphNormal } from "../skeletal-pose/evaluateSparseMorphNormal";
import { evaluateSparseMorphPosition } from "../skeletal-pose/evaluateSparseMorphPosition";
import { attachPreparedMeshBuffers } from "./attachPreparedMeshBuffers";
import { bindSparseMorphTargets } from "./bindSparseMorphTargets";
import { buildGeometry } from "./buildGeometry";
import { readPreparedMeshBuffers } from "./readPreparedMeshBuffers";
import { readSparseMorphLayout } from "./readSparseMorphLayout";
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
    const layout = readSparseMorphLayout(geometry)!;
    assert.ok(layout !== undefined);
    const weights: number[] = new Array<number>(layout.targetCount).fill(0);
    weights[index] = 1;
    const out: number[] = [];
    const vec: THREE.Vector3 = new THREE.Vector3();
    for (let v: number = 0; v < layout.vertexCount; ++v) {
      if (channel === "position")
        evaluateSparseMorphPosition(layout, v, 0, 0, 0, weights, vec);
      else evaluateSparseMorphNormal(layout, v, weights, vec.set(0, 0, 0));
      out.push(vec.x, vec.y, vec.z);
    }
    return out;
  } finally {
    geometry.dispose();
  }
}

describe("splitMeshMorphRegions", (): void => {
  test("keeps every coordinate set of each vertex", (): void => {
    const mesh: IAutoMovieMesh = strip([
      { name: "lift", driver: null, indices: [0], positions: [0, 0, 1], normals: null } as unknown as IAutoMovieMeshMorphTarget,
    ]);
    mesh.moreUvs = [mesh.uvs!.map((value: number): number => 1 - value), mesh.uvs!.map((value: number): number => 2 * value)];
    const pieces: ReturnType<typeof splitMeshMorphRegions> = splitMeshMorphRegions(mesh);
    assert.equal(pieces.length, 2);
    for (const piece of pieces) {
      assert.deepEqual(piece.moreUvs![0], piece.uvs!.map((value: number): number => 1 - value));
      assert.deepEqual(piece.moreUvs![1], piece.uvs!.map((value: number): number => 2 * value));
    }
  });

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
          bindSparseMorphTargets(drawn);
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
          const layout = readSparseMorphLayout(geometry)!;
          assert.equal(layout.targetCount, 2);
          if (source.includes(0)) {
            const n: THREE.Vector3 = evaluateSparseMorphNormal(
              layout,
              source.indexOf(0),
              [1, 0],
              new THREE.Vector3(),
            ) as THREE.Vector3;
            assert.ok(Math.abs(n.x - 1) < 1e-7);
          } else assert.equal(layout.hasNormals, false);
        } finally {
          geometry.dispose();
        }
      }
    } finally {
      material.dispose();
    }
  });

  test("keeps sparse triples aligned across gaps and a shared corner", (): void => {
    const pieces: IAutoMovieMesh[] = splitMeshMorphRegions(contactStrip([{
      name: "bend",
      indices: [0, 4, 6, 11],
      positions: [0, 0, 1, 0, 0, 2, 0, 0, 3, 0, 0, 4],
      normals: [0.1, 0, 0, 0.2, 0, 0, 0.3, 0, 0, 0.4, 0, 0],
    }]));
    let seam: number = 0;
    const vec: THREE.Vector3 = new THREE.Vector3();
    for (const piece of pieces) {
      if (!piece.targets) continue;
      const built = buildGeometry({ type: "mesh", mesh: piece });
      assert.ok(built.success);
      const geometry: THREE.BufferGeometry = built.value;
      try {
        const layout = readSparseMorphLayout(geometry)!;
        for (const [i, vertex] of sourcesOf(piece).entries()) {
          const z: number = vertex === 0 ? 1 : vertex === 4 ? 2 : vertex === 6 ? 3 : vertex === 11 ? 4 : 0;
          if (vertex === 6) ++seam;
          evaluateSparseMorphPosition(layout, i, 0, 0, 0, [1], vec);
          assert.ok(Math.abs(vec.z - z) < 1e-7);
          evaluateSparseMorphNormal(layout, i, [1], vec.set(0, 0, 0));
          assert.ok(Math.abs(vec.x - z / 10) < 1e-3);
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
        return Array.from(piece.indices!, (i: number): number => source[i]!);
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
      bindSparseMorphTargets(right);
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

  test("preserves private typed buffers through region splitting into zero-copy geometry upload", (): void => {
    const plain: IAutoMovieMesh = strip([
      {
        name: "a",
        indices: [0, 7],
        positions: [0, 0, 0.25, 0, 0, 0.5],
        normals: [0.25, 0, 0, 0, 0.5, 0],
      },
    ]);
    const colors: Float32Array = new Float32Array(plain.positions.length).fill(1);
    colors[0] = 0.5;
    const reliefWeights: Float32Array = new Float32Array(
      plain.positions.length / 3,
    ).fill(0.5);
    const typedMesh: IAutoMovieMesh = {
      positions: [],
      normals: null,
      uvs: null,
      indices: null,
      skin: {
        joints: plain.skin!.joints,
        boneIndices: Uint16Array.from(plain.skin!.boneIndices),
        weights: Float32Array.from(plain.skin!.weights),
      },
      targets: [
        {
          name: "a",
          indices: Uint32Array.from([0, 7]),
          positions: Float32Array.from([0, 0, 0.25, 0, 0, 0.5]),
          normals: Float32Array.from([0.25, 0, 0, 0, 0.5, 0]),
        },
      ],
    };
    attachPreparedMeshBuffers(typedMesh, {
      positions: Float32Array.from(plain.positions),
      normals: Float32Array.from(
        Array.from({ length: plain.positions.length }, (_: unknown, i: number): number =>
          i % 3 === 2 ? -1 : 0,
        ),
      ),
      uvs: Float32Array.from(plain.uvs!),
      colors,
      reliefWeights,
      indices: Uint32Array.from(plain.indices!),
    });

    const pieces: IAutoMovieMesh[] = splitMeshMorphRegions(typedMesh);
    assert.equal(pieces.length, 2);
    for (const key of [
      "positions",
      "normals",
      "uvs",
      "colors",
      "reliefWeights",
      "indices",
    ] as const)
      assert.equal(
        typeof Object.getOwnPropertyDescriptor(typedMesh, key)?.get,
        "function",
      );

    for (const piece of pieces) {
      const pieceBuffers = readPreparedMeshBuffers(piece)!;
      assert.ok(pieceBuffers !== undefined);
      assert.ok(pieceBuffers.positions instanceof Float32Array);
      assert.ok(pieceBuffers.normals instanceof Float32Array);
      assert.ok(pieceBuffers.uvs instanceof Float32Array);
      assert.ok(pieceBuffers.colors instanceof Float32Array);
      assert.ok(pieceBuffers.reliefWeights instanceof Float32Array);
      assert.ok(pieceBuffers.indices instanceof Uint16Array);
      assert.ok(piece.skin!.boneIndices instanceof Uint16Array);
      assert.ok(piece.skin!.weights instanceof Float32Array);
      for (const target of piece.targets ?? []) {
        assert.ok(target.indices instanceof Uint32Array);
        assert.ok(target.positions instanceof Float32Array);
        assert.ok(target.normals instanceof Float32Array);
      }

      const built = buildGeometry({ type: "mesh", mesh: piece });
      assert.ok(built.success);
      const geometry: THREE.BufferGeometry = built.value;
      try {
        assert.strictEqual(
          geometry.getAttribute("position").array,
          pieceBuffers.positions,
        );
        assert.strictEqual(
          geometry.getAttribute("normal").array,
          pieceBuffers.normals,
        );
        assert.strictEqual(geometry.getAttribute("uv").array, pieceBuffers.uvs);
        assert.strictEqual(
          geometry.getAttribute("color").array,
          pieceBuffers.colors,
        );
        assert.strictEqual(
          geometry.getAttribute("reliefWeight").array,
          pieceBuffers.reliefWeights,
        );
        assert.strictEqual(geometry.getIndex()?.array, pieceBuffers.indices);
        assert.strictEqual(
          geometry.getAttribute("skinIndex").array,
          piece.skin!.boneIndices,
        );
        assert.strictEqual(
          geometry.getAttribute("skinWeight").array,
          piece.skin!.weights,
        );
        for (const key of [
          "positions",
          "normals",
          "uvs",
          "colors",
          "reliefWeights",
          "indices",
        ] as const)
          assert.equal(
            typeof Object.getOwnPropertyDescriptor(piece, key)?.get,
            "function",
          );
      } finally {
        geometry.dispose();
      }
    }
  });

  test("upgrades typed piece indices to Uint32Array at 65536 vertices to avoid WebGL2 primitive restart 0xFFFF", (): void => {
    const vertexCount: number = 65539;
    const positions: Float32Array = new Float32Array(vertexCount * 3);
    const normals: Float32Array = new Float32Array(vertexCount * 3);
    for (let v: number = 0; v < vertexCount; ++v) {
      positions[3 * v] = v * 0.001;
      normals[3 * v + 2] = 1;
    }
    // 65536 unique vertices in static triangles (0..65535) plus 1 morphed triangle (65536..65538).
    const staticTriangles: number = 65534;
    const indices: Uint32Array = new Uint32Array((staticTriangles + 1) * 3);
    for (let t: number = 0; t < staticTriangles; ++t) {
      indices[3 * t] = 0;
      indices[3 * t + 1] = t + 1;
      indices[3 * t + 2] = t + 2;
    }
    const morphBase: number = staticTriangles * 3;
    indices[morphBase] = 65536;
    indices[morphBase + 1] = 65537;
    indices[morphBase + 2] = 65538;

    const mesh: IAutoMovieMesh = {
      positions: [],
      normals: null,
      uvs: null,
      indices: null,
      skin: null,
      targets: [
        {
          name: "tip",
          indices: new Uint32Array([65536]),
          positions: new Float32Array([0, 0, 0.05]),
          normals: null,
        },
      ],
    };
    Object.defineProperty(mesh, Symbol.for("automovie.preparedMeshBuffers"), {
      value: { positions, normals, indices },
      enumerable: false,
      configurable: true,
    });

    const pieces: IAutoMovieMesh[] = splitMeshMorphRegions(mesh);
    assert.equal(pieces.length, 2);
    const staticPieceBuffers = readPreparedMeshBuffers(pieces[0]!)!;
    const morphPieceBuffers = readPreparedMeshBuffers(pieces[1]!)!;
    assert.ok(staticPieceBuffers.positions instanceof Float32Array);
    assert.equal(staticPieceBuffers.positions.length / 3, 65536);
    assert.ok(staticPieceBuffers.indices instanceof Uint32Array);
    assert.ok(morphPieceBuffers.positions instanceof Float32Array);
    assert.equal(morphPieceBuffers.positions.length / 3, 3);
    assert.ok(morphPieceBuffers.indices instanceof Uint16Array);
  });
});
