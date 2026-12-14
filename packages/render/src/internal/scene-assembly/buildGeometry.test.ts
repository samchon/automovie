import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreGeometry } from "@automovie/core";
import type {
  IAutoMovieMesh,
  IAutoMovieTessellation,
} from "@automovie/interface";
import * as THREE from "three";

import { evaluateSparseMorphNormal } from "../skeletal-pose/evaluateSparseMorphNormal";
import { evaluateSparseMorphPosition } from "../skeletal-pose/evaluateSparseMorphPosition";
import { buildGeometry } from "./buildGeometry";
import { readSparseMorphLayout } from "./readSparseMorphLayout";

function build(input: Parameters<typeof buildGeometry>[0]): THREE.BufferGeometry {
  const result: ReturnType<typeof buildGeometry> = buildGeometry(input);
  assert(result.success);
  return result.value;
}

describe("buildGeometry", (): void => {
  // One triangle in the z = 0 plane, counter-clockwise from +z.
  const triangle: IAutoMovieMesh = {
    positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
    normals: null,
    indices: [0, 1, 2],
    skin: null,
    uvs: null,
  };

  function array(attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute | undefined): number[] {
    assert.ok(attribute !== undefined);
    return Array.from(attribute.array as ArrayLike<number>);
  }

  test("uploads a primitive's engine tessellation", (): void => {
    const shape = { type: "sphere", radius: 1 } as const;
    const expected: IAutoMovieTessellation = AutoMovieCoreGeometry.tessellate(shape);
    const geometry: THREE.BufferGeometry = build({ type: "primitive", shape });
    assert.deepEqual(array(geometry.getAttribute("position")), Array.from(Float32Array.from(expected.positions)));
    assert.deepEqual(array(geometry.getAttribute("normal")), Array.from(Float32Array.from(expected.normals)));
    assert.deepEqual(array(geometry.getIndex() ?? undefined), expected.indices);
    geometry.dispose();
  });

  test("uploads one UV set, colours, relief weights and skin of a raw mesh", (): void => {
    const geometry: THREE.BufferGeometry = build({
      type: "mesh",
      mesh: {
        ...triangle,
        normals: [0, 0, 1, 0, 0, 1, 0, 0, 1],
        uvs: [0, 0, 1, 0, 0, 1],
        colors: [1, 0, 0, 0, 1, 0, 0, 0, 1],
        reliefWeights: [1, 0.5, 0],
        skin: {
          joints: ["hips", "spine", "chest"],
          boneIndices: [0, 1, 0, 0, 1, 0, 0, 0, 2, 1, 0, 0],
          weights: [0.5, 0.5, 0, 0, 1, 0, 0, 0, 0.75, 0.25, 0, 0],
        },
      },
    });
    assert.deepEqual(array(geometry.getAttribute("uv")), [0, 0, 1, 0, 0, 1]);
    assert.equal(geometry.hasAttribute("uv1"), false);
    assert.deepEqual(array(geometry.getAttribute("color")), [1, 0, 0, 0, 1, 0, 0, 0, 1]);
    assert.deepEqual(array(geometry.getAttribute("reliefWeight")), [1, 0.5, 0]);
    assert.ok(geometry.getAttribute("skinIndex").array instanceof Uint16Array);
    assert.deepEqual(array(geometry.getAttribute("skinIndex")), [0, 1, 0, 0, 1, 0, 0, 0, 2, 1, 0, 0]);
    assert.deepEqual(array(geometry.getAttribute("skinWeight")), [0.5, 0.5, 0, 0, 1, 0, 0, 0, 0.75, 0.25, 0, 0]);
    geometry.dispose();
  });

  test("uploads a part skin's influences as the skin attributes", (): void => {
    const rest = {
      translation: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    };
    const geometry: THREE.BufferGeometry = build({
      type: "mesh",
      mesh: {
        ...triangle,
        partSkin: {
          joints: ["thigh", "shin"],
          binds: [rest, rest],
          boneIndices: [0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0],
          weights: [1, 0, 0, 0, 0.5, 0.5, 0, 0, 1, 0, 0, 0],
        },
      },
    });
    assert.ok(geometry.getAttribute("skinIndex").array instanceof Uint16Array);
    assert.deepEqual(array(geometry.getAttribute("skinIndex")), [0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0]);
    assert.deepEqual(array(geometry.getAttribute("skinWeight")), [1, 0, 0, 0, 0.5, 0.5, 0, 0, 1, 0, 0, 0]);
    geometry.dispose();
  });

  test("computes vertex normals only for a mesh without authored ones", (): void => {
    const geometry: THREE.BufferGeometry = build({ type: "mesh", mesh: triangle });
    // The counter-clockwise triangle faces +z.
    assert.deepEqual(array(geometry.getAttribute("normal")), [0, 0, 1, 0, 0, 1, 0, 0, 1]);
    assert.equal(geometry.hasAttribute("uv"), false);
    assert.equal(geometry.hasAttribute("skinIndex"), false);
    geometry.dispose();
  });

  test("turns morph targets into a named sparse layout with no normal tables when omitted", (): void => {
    // Dyadic deltas are exact in both Float32 positions and Float16 normals.
    const bend = { name: "bend", positions: [0, 0, 0, 0, 0, 0.5, 0, 0, 0], normals: [0, 0, 0, 0.25, 0, -0.125, 0, 0, 0] };
    const shift = { name: "shift", positions: [0.25, 0, 0, 0.25, 0, 0, 0.25, 0, 0], normals: null };
    const geometry: THREE.BufferGeometry = build({ type: "mesh", mesh: { ...triangle, targets: [bend, shift] } });
    assert.equal(geometry.morphAttributes.position, undefined);
    assert.equal(geometry.morphAttributes.normal, undefined);
    const layout = readSparseMorphLayout(geometry)!;
    assert.ok(layout !== undefined);
    assert.deepEqual(layout.names, ["bend", "shift"]);
    assert.equal(layout.hasNormals, true);
    assert.equal(layout.posEntryCount, 4);
    assert.equal(layout.normEntryCount, 1);
    const point: THREE.Vector3 = new THREE.Vector3();
    const outShift: number[] = [];
    const outBendNorm: number[] = [];
    const outShiftNorm: number[] = [];
    for (let v: number = 0; v < 3; ++v) {
      evaluateSparseMorphPosition(layout, v, 0, 0, 0, [0, 1], point);
      outShift.push(point.x, point.y, point.z);
      evaluateSparseMorphNormal(layout, v, [1, 0], point.set(0, 0, 0));
      outBendNorm.push(point.x, point.y, point.z);
      evaluateSparseMorphNormal(layout, v, [0, 1], point.set(0, 0, 0));
      outShiftNorm.push(point.x, point.y, point.z);
    }
    assert.deepEqual(outShift, shift.positions);
    assert.deepEqual(outBendNorm, bend.normals);
    assert.deepEqual(outShiftNorm, new Array(9).fill(0));
    const positionOnly: THREE.BufferGeometry = build({ type: "mesh", mesh: { ...triangle, targets: [shift] } });
    const posOnlyLayout = readSparseMorphLayout(positionOnly)!;
    assert.equal(posOnlyLayout.hasNormals, false);
    assert.equal(posOnlyLayout.normEntryTexture, null);
    assert.equal(posOnlyLayout.normOffsetTexture, null);
    geometry.dispose();
    positionOnly.dispose();
  });

  test("packs a sparse target identically to its dense form without allocating zero entries", (): void => {
    const dense = { name: "bend", positions: [0, 0, 0, 0, 0, 0.5, 0, 0, 0], normals: [0, 0, 0, 0.25, 0, -0.125, 0, 0, 0] };
    const sparse = { name: "bend", indices: [1], positions: [0, 0, 0.5], normals: [0.25, 0, -0.125] };
    const shift = { name: "shift", indices: [0, 2], positions: [0.25, 0, 0, 0.25, 0, 0], normals: null };
    const geometry: THREE.BufferGeometry = build({ type: "mesh", mesh: { ...triangle, targets: [sparse, shift] } });
    const layout = readSparseMorphLayout(geometry)!;
    assert.equal(layout.posEntryCount, 3);
    assert.equal(layout.normEntryCount, 1);
    const point: THREE.Vector3 = new THREE.Vector3();
    const pos0: number[] = [];
    const norm0: number[] = [];
    const pos1: number[] = [];
    const norm1: number[] = [];
    for (let v: number = 0; v < 3; ++v) {
      evaluateSparseMorphPosition(layout, v, 0, 0, 0, [1, 0], point);
      pos0.push(point.x, point.y, point.z);
      evaluateSparseMorphNormal(layout, v, [1, 0], point.set(0, 0, 0));
      norm0.push(point.x, point.y, point.z);
      evaluateSparseMorphPosition(layout, v, 0, 0, 0, [0, 1], point);
      pos1.push(point.x, point.y, point.z);
      evaluateSparseMorphNormal(layout, v, [0, 1], point.set(0, 0, 0));
      norm1.push(point.x, point.y, point.z);
    }
    assert.deepEqual(pos0, dense.positions);
    assert.deepEqual(norm0, dense.normals);
    assert.deepEqual(pos1, [0.25, 0, 0, 0, 0, 0, 0.25, 0, 0]);
    assert.deepEqual(norm1, new Array(9).fill(0));
    geometry.dispose();
  });
});
