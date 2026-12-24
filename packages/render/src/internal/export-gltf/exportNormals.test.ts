import assert from "node:assert/strict";
import { type GLTF, GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { nclose } from "@automovie/config";
import { AutoMovieGeometryBicubicAtlasOperations, AutoMovieGeometryPrimitiveMeshingOperations } from "@automovie/geometry";
import { AutoMovieExport } from "@automovie/exchange";
import type {
  IAutoMovieBicubicAtlasGeometry,
  IAutoMovieExportAdmission,
  IAutoMovieExportError,
  IAutoMovieExportSource,
  IAutoMovieGeometry,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMoviePrimitiveShape,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IMorphRegion } from "../scene-assembly/IMorphRegion";
import { buildGeometry } from "../scene-assembly/buildGeometry";
import { splitMeshMorphRegions } from "../scene-assembly/splitMeshMorphRegions";
import { createSkeleton } from "../test/archetypes/createSkeleton";
import { createModel } from "../test/engine/createModel";

/**
 * Three r187 `BufferGeometry.computeVertexNormals` is the reference. Render
 * draws a mesh without normals through it, and the GLTFLoader reimport can
 * recompute it over the delivered streams. Both evaluate the same binary64
 * cross products, binary32 partial sums and reciprocal-length scaling in the
 * same order as the export, so the stated tolerance is zero.
 *
 * Three leaves an unreferenced or vanishing sum at the zero vector and an
 * overflowing sum at NaN. A glTF NORMAL must be a unit vector, so the export
 * gives such a vertex the +Z axis, and names the part when a face reads it.
 */
const EXACT: number = 0;

/**
 * Render narrows realized unit directions. The export first divides each by
 * its binary64 length, which moves a component by about 1e-16. The two
 * roundings then differ by at most one binary32 spacing on [0.5, 1].
 */
const NARROWED: number = 2 ** -24;

/** A binary32 sum absorbs this contribution after the first face at the shared vertices. */
const ABSORBED: number = 2 ** -25;

/** The rounded scale of a (1, 0, 1) sum, as both implementations compute it. */
const DIAGONAL: number = Math.fround(1 / Math.sqrt(2));

/**
 * Three faces share vertex 0 (the origin) and vertex 1 (0, 1, 0).
 *
 * The face vectors are (1, 0, 1), (0, 0, 2⁻²⁵) and (0, 0, −1). Their exact sum
 * has z = 2⁻²⁵, but each binary32 partial sum absorbs the middle face, so both
 * shared normals are exactly (1, 0, 0). The fourth face repeats vertex 0 and
 * contributes zero. Vertex 5 is never referenced.
 */
const POSITIONS: readonly number[] = [
  0, 0, 0, 0, 1, 0, -1, 0, 1, -ABSORBED, 0, 0, 1, 0, 0, 5, 5, 5,
];
const FACES: readonly number[] = [2, 0, 1, 3, 0, 1, 4, 0, 1, 1, 0, 0];
const EXPECTED: readonly number[] = [
  1, 0, 0, 1, 0, 0, DIAGONAL, 0, DIAGONAL, 0, 0, 1, 0, 0, -1, 0, 0, 1,
];

function mesh(positions: readonly number[], indices: readonly number[] | null): IAutoMovieMesh {
  return {
    positions: [...positions], normals: null, uvs: null,
    indices: indices && [...indices], skin: null,
  };
}

/** Reverse each face as (c, b, a), which negates every cross product exactly. */
function reverse(order: readonly number[]): number[] {
  return order.flatMap((_: number, i: number): number[] =>
    i % 3 === 0 ? [order[i + 2]!, order[i + 1]!, order[i]!] : []);
}

function soup(positions: readonly number[], faces: readonly number[]): number[] {
  return faces.flatMap((index: number): number[] => positions.slice(3 * index, 3 * index + 3));
}

/** Admit one part. Only inexact positions or authored directions need the approximation grant. */
async function prepare(
  geometry: IAutoMovieGeometry,
  approximate: boolean = false,
  skeleton: IAutoMovieSkeleton | null = null,
): ReturnType<IAutoMovieExportAdmission["prepare"]> {
  const model: IAutoMovieModel = createModel(skeleton);
  model.parts[0]!.geometry = geometry;
  const admission: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit({
    request: {
      type: "model", model: model.id, revision: "r", evaluation: { type: "rest" },
      target: { format: "glb", recipient: "Three r187", extensions: [], influences: 4 },
      required: ["geometry"], budgets: [],
      allow: approximate ? [{ feature: "geometry", loss: "approximated", source: null }] : [],
      limits: { captureBytes: 4096, outputBytes: 65536, samples: 1 },
    },
    source: {
      acquire: (): IAutoMovieExportSource.IGeneration => ({
        revision: "r", captureBytes: 0, basis: "right-handed-y-up", metersPerUnit: 1,
        models: [model], scenes: [], production: null, resources: [], clips: [], outcomes: [],
        release(): void {},
      }),
    },
  });
  assert.ok(admission.success);
  assert.equal(admission.warnings, undefined);
  return admission.value.prepare();
}

/** Write the GLB with exactly the stated findings and read its only primitive back through Three's loader. */
async function deliver(
  input: IAutoMovieGeometry,
  source: Pick<IAutoMovieMesh, "positions" | "indices">,
  approximate: boolean = false,
  skeleton: IAutoMovieSkeleton | null = null,
  told: readonly unknown[][] = [],
): Promise<THREE.BufferGeometry> {
  const plan: Awaited<ReturnType<typeof prepare>> = await prepare(input, approximate, skeleton);
  assert.ok(plan.success, JSON.stringify(plan));
  assert.deepEqual((plan.warnings ?? []).map((error: IAutoMovieExportError): unknown[] =>
    [error.kind, error.path, error.reason, error.value]), told);
  const written: ReturnType<typeof plan.value.write> = plan.value.write();
  assert.ok(written.success);
  const gltf: GLTF = await new GLTFLoader().parseAsync(written.value.files[0]!.bytes.buffer, "");
  const loaded: THREE.Object3D | undefined = gltf.scene.getObjectByProperty("isMesh", true);
  assert.ok(loaded instanceof THREE.Mesh);
  const geometry: THREE.BufferGeometry = loaded.geometry;
  const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = geometry.getAttribute("position");
  // The differential is meaningful only over the source vertices and faces.
  assert.equal(position.count, source.positions.length / 3);
  for (let i: number = 0; i < source.positions.length; ++i)
    assert.equal(position.array[i], Math.fround(source.positions[i]!));
  if (source.indices === null) assert.equal(geometry.index, null);
  else assert.deepEqual(Array.from(geometry.index!.array), source.indices);
  return geometry;
}

/** Read the normals Render's draw path builds for a geometry. */
function shade(geometry: IAutoMovieGeometry): Float32Array {
  const built: ReturnType<typeof buildGeometry> = buildGeometry(geometry);
  assert.ok(built.success);
  const normals: Float32Array = Float32Array.from(built.value.getAttribute("normal").array);
  built.value.dispose();
  return normals;
}

/** Recompute normals over the reimported streams. */
function recompute(geometry: THREE.BufferGeometry): Float32Array {
  const copy: THREE.BufferGeometry = geometry.clone();
  copy.deleteAttribute("normal");
  copy.computeVertexNormals();
  const normals: Float32Array = Float32Array.from(copy.getAttribute("normal").array);
  copy.dispose();
  return normals;
}

function referenced(source: IAutoMovieMesh): Set<number> {
  const count: number = source.positions.length / 3;
  return new Set(source.indices ?? Array.from({ length: count }, (_: unknown, i: number): number => i));
}

/** Compare the delivery with both references and return its normals. */
async function compare(source: IAutoMovieMesh): Promise<Float32Array> {
  const geometry: THREE.BufferGeometry = await deliver({ type: "mesh", mesh: source }, source);
  const exported: Float32Array = Float32Array.from(geometry.getAttribute("normal").array);
  const render: Float32Array = shade({ type: "mesh", mesh: source });
  const reimport: Float32Array = recompute(geometry);
  geometry.dispose();
  const used: Set<number> = referenced(source);
  for (let i: number = 0; i < exported.length; ++i) {
    const vertex: number = Math.floor(i / 3);
    assert.equal(render[i], reimport[i], `Three references disagree at component ${i}`);
    if (used.has(vertex))
      assert.ok(nclose(exported[i]!, render[i]!, EXACT), `component ${i}: ${exported[i]} versus ${render[i]}`);
    else {
      assert.equal(render[i], 0);
      assert.equal(exported[i], i % 3 === 2 ? 1 : 0);
    }
  }
  return exported;
}

function assertNormals(actual: ArrayLike<number>, expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  for (let i: number = 0; i < expected.length; ++i)
    assert.ok(nclose(actual[i]!, expected[i]!, EXACT), `component ${i}: ${actual[i]} versus ${expected[i]}`);
}

/** Require +Z at the witness and one finding at its part, then return Render's witness normal. */
async function substitute(source: IAutoMovieMesh, witness: number): Promise<number[]> {
  const geometry: THREE.BufferGeometry = await deliver({ type: "mesh", mesh: source }, source, false, null, [
    ["binding", JSON.stringify(["model", "model-1", "part", "part-1"]),
      "The faces around a vertex give it no normal. It is written along +Z.", null],
  ]);
  const exported: ArrayLike<number> = geometry.getAttribute("normal").array;
  geometry.dispose();
  assertNormals(Array.from(exported).slice(3 * witness, 3 * witness + 3), [0, 0, 1]);
  return Array.from(shade({ type: "mesh", mesh: source }).subarray(3 * witness, 3 * witness + 3));
}

describe("exported vertex normals against Three r187 computeVertexNormals", (): void => {
  test("matches indexed binary32 accumulation, a repeated-index face and reversed winding", async (): Promise<void> => {
    const forward: Float32Array = await compare(mesh(POSITIONS, FACES));
    assertNormals(forward, EXPECTED);
    const backward: Float32Array = await compare(mesh(POSITIONS, reverse(FACES)));
    // The unreferenced vertex keeps +Z instead of turning over.
    assertNormals(backward, EXPECTED.map((value: number, i: number): number => i >= 15 ? value : -value));
  });

  test("matches the unindexed face path in both windings", async (): Promise<void> => {
    // Without shared vertices each corner carries its own face's unit vector.
    const faces: readonly number[] = FACES.slice(0, 9);
    const expected: number[] = [[DIAGONAL, 0, DIAGONAL], [0, 0, 1], [0, 0, -1]]
      .flatMap((face: number[]): number[] => [...face, ...face, ...face]);
    assertNormals(await compare(mesh(soup(POSITIONS, faces), null)), expected);
    assertNormals(await compare(mesh(soup(POSITIONS, reverse(faces)), null)),
      expected.map((value: number): number => -value));
  });

  test("draws the delivered normals on a skinned mesh split into morph regions", async (): Promise<void> => {
    // Lifting vertex 2 puts its face in a morph region and leaves the other
    // faces static, so Render shades the whole mesh before splitting it. Both
    // pieces hold the shared vertices 0 and 1, where the absorbed face leaves
    // exactly (1, 0, 0).
    const vertices: number = POSITIONS.length / 3;
    const source: IAutoMovieMesh = {
      ...mesh(POSITIONS, FACES),
      skin: {
        joints: ["hips"],
        boneIndices: Array.from({ length: 4 * vertices }, (): number => 0),
        weights: Array.from({ length: 4 * vertices }, (_: unknown, i: number): number => i % 4 === 0 ? 1 : 0),
      },
      targets: [{ name: "lift", indices: [2], positions: [0, 0, 0.125], normals: null }],
    };
    const pieces: IMorphRegion[] = splitMeshMorphRegions(source);
    assert.equal(pieces.length, 2);
    const geometry: THREE.BufferGeometry = await deliver({ type: "mesh", mesh: source }, source, false, createSkeleton());
    const exported: Float32Array = Float32Array.from(geometry.getAttribute("normal").array);
    geometry.dispose();
    assertNormals(exported, EXPECTED);
    for (const piece of pieces) {
      const drawn: Float32Array = shade({ type: "mesh", mesh: piece });
      piece.sourceVertices!.forEach((vertex: number, k: number): void =>
        assertNormals(drawn.subarray(3 * k, 3 * k + 3), Array.from(exported.subarray(3 * vertex, 3 * vertex + 3))));
    }
  });

  test("delivers every stock primitive with the directions Render draws", async (): Promise<void> => {
    const shapes: IAutoMoviePrimitiveShape[] = [
      { type: "box", width: 0.4, height: 0.6, depth: 0.2 },
      { type: "plane", width: 1, depth: 2 },
      { type: "sphere", radius: 0.3 },
      { type: "capsule", radius: 0.2, height: 0.8 },
      { type: "cylinder", radius: 0.25, height: 0.5 },
      { type: "cone", radius: 0.25, height: 0.5 },
    ];
    for (const shape of shapes) {
      const input: IAutoMovieGeometry = { type: "primitive", shape };
      const geometry: THREE.BufferGeometry = await deliver(input, AutoMovieGeometryPrimitiveMeshingOperations.tessellate(shape), true);
      const exported: ArrayLike<number> = geometry.getAttribute("normal").array;
      const render: Float32Array = shade(input);
      geometry.dispose();
      assert.equal(exported.length, render.length);
      for (let i: number = 0; i < render.length; ++i)
        assert.ok(nclose(exported[i]!, render[i]!, NARROWED), `${shape.type} component ${i}: ${exported[i]} versus ${render[i]}`);
    }
  });

  test("delivers a curved bicubic atlas with the directions Render draws", async (): Promise<void> => {
    // A Bernstein dome over the unit square: the four interior controls rise
    // by a quarter metre, so the realized normals vary over the patch.
    const input: IAutoMovieBicubicAtlasGeometry = {
      type: "bicubic-atlas",
      topologyDomain: "dome",
      controls: Array.from({ length: 16 }, (_: unknown, i: number): IAutoMovieVector3 => {
        const column: number = i % 4;
        const row: number = Math.floor(i / 4);
        const interior: boolean = column % 3 !== 0 && row % 3 !== 0;
        return { x: column / 3, y: row / 3, z: interior ? 0.25 : 0 };
      }),
      patches: [{ id: "dome", controlIds: Array.from({ length: 16 }, (_: unknown, i: number): number => i) }],
      tolerance: 0.01,
      maxCells: 1024,
      maxVertices: 16384,
    };
    const realized: ReturnType<typeof AutoMovieGeometryBicubicAtlasOperations.realizeBicubicAtlas64> =
      AutoMovieGeometryBicubicAtlasOperations.realizeBicubicAtlas64(input);
    assert.ok(realized.success && realized.value.complete, JSON.stringify({
      errors: realized.success ? [] : realized.errors,
      diagnostics: realized.value?.diagnostics,
    }));
    const source: IAutoMovieMesh = realized.value.mesh;
    assert.ok(source.normals !== null && source.indices !== null);
    // Both sides realize the same atlas.
    const geometry: THREE.BufferGeometry = await deliver(input, source, true);
    const exported: ArrayLike<number> = geometry.getAttribute("normal").array;
    const render: Float32Array = shade(input);
    geometry.dispose();
    assert.equal(exported.length, render.length);
    for (let i: number = 0; i < render.length; ++i)
      assert.ok(nclose(exported[i]!, render[i]!, NARROWED), `component ${i}: ${exported[i]} versus ${render[i]}`);
  });

  test("writes +Z and names the part for a referenced vanishing or overflowing sum that Three shades as zero or NaN", async (): Promise<void> => {
    // Three's unindexed path stores a −0 cross component unchanged, so zeros compare numerically.
    const tiny: number = 2 ** -76;
    const vanishing: [IAutoMovieMesh, number][] = [
      // The unreferenced vertex of the accepted fixture, now used only by a repeated-index face.
      [mesh(POSITIONS, [...FACES, 5, 5, 0]), 5],
      // A face and its exact reverse cancel at all three corners.
      [mesh(POSITIONS, [2, 0, 1, ...reverse([2, 0, 1])]), 0],
      // A collinear face in an unindexed soup.
      [mesh([...soup(POSITIONS, FACES.slice(0, 3)), 0, 0, 0, 1, 0, 0, 2, 0, 0], null), 3],
      // Legs of 2⁻⁷⁶ m give a binary64 area vector of 2⁻¹⁵², below the least binary32 subnormal.
      [mesh([-tiny, 0, 0, 0, 0, 0, 0, tiny, 0], null), 0],
    ];
    for (const [source, witness] of vanishing)
      assertNormals(await substitute(source, witness), [0, 0, 0]);
    // Legs of 2⁶⁴ m give 2¹²⁸, past the binary32 maximum. Three then scales infinity by zero.
    const huge: number = 2 ** 64;
    const overflow: number[] = await substitute(mesh([-huge, 0, 0, 0, 0, 0, 0, huge, 0], null), 0);
    assert.ok(overflow[0] === 0 && overflow[1] === 0 && Number.isNaN(overflow[2]));
  });
});
