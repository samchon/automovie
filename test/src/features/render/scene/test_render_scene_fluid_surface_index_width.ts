import type { IAutoMovieFluidSurface } from "@automovie/interface";
import {
  AutoMovieRenderFluidSurface,
  type IAutoMovieRenderFluidSurfaceObject,
} from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";

/**
 * Keep only compatible owned index storage during water mesh updates.
 *
 * Scenarios:
 *
 * 1. Equal-size triangles copy new values into the same Uint16 array.
 * 2. Index 65535 promotes to Uint32. A second wide triangle reuses that array.
 *    Index 65534 then demotes to Uint16. Replacements advance the version.
 * 3. Replaced attributes or arrays and changed layouts leave the previous
 *    values intact and receive fresh packed storage.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the width threshold, update versions and ownership conditions exercised through Render.
 * @evidence contracts/development/testing.md#behavioral-verification Uploads one triangle at a time through the public water mesh entry and observes Three's index attribute, copied storage, layout and version. Installs caller-owned storage through the native geometry API.
 * @evidence contracts/development/testing.md#independent-expectations WebGL reserves 65535 for primitive restart in a Uint16 index, so 65534 fits and 65535 requires Uint32. Cyclic permutations of the triangles change their packed values without changing their length. A complete upload clears any partial ranges and advances the version once.
 */
export function test_render_scene_fluid_surface_index_width(): void {
  const positions: number[] = new Array<number>(3 * 65537).fill(0);
  positions[5] = 1;
  for (const vertex of [65534, 65535, 65536]) positions[3 * vertex] = 1;
  const sample: IAutoMovieFluidSurface = {
    domain: "index-width",
    step: 0,
    mesh: {
      positions,
      normals: null,
      uvs: null,
      indices: [0, 1, 65534],
      skin: null,
    },
    flow: new Array<number>(2 * 65537).fill(0),
    bounds: { min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 0, z: 1 } },
  };
  const surface: IAutoMovieRenderFluidSurfaceObject =
    AutoMovieRenderFluidSurface.buildFluidSurfaceObject({ surface: sample });
  const geometry: THREE.BufferGeometry = surface.object.geometry;
  try {
    const narrow: THREE.BufferAttribute = expectIndex(
      Uint16Array,
      [0, 1, 65534],
    );
    const narrowArray: THREE.TypedArray = narrow.array;
    const initialVersion: number = narrow.version;
    narrow.addUpdateRange(0, 1);
    const indices: number[] = [65534, 0, 1];
    updateIndex(indices);
    indices[0] = 2;
    assert.equal(expectIndex(Uint16Array, [65534, 0, 1]), narrow);
    assert.equal(narrow.array, narrowArray);
    assert.equal(narrow.version, initialVersion + 1);

    updateIndex([0, 1, 65535]);
    const wide: THREE.BufferAttribute = expectIndex(Uint32Array, [0, 1, 65535]);
    assert.notEqual(wide, narrow);
    assert.equal(wide.version, narrow.version + 1);
    const wideArray: THREE.TypedArray = wide.array;
    const wideVersion: number = wide.version;
    updateIndex([1, 65536, 0]);
    assert.equal(expectIndex(Uint32Array, [1, 65536, 0]), wide);
    assert.equal(wide.array, wideArray);
    assert.equal(wide.version, wideVersion + 1);

    updateIndex([1, 65534, 0]);
    const demoted: THREE.BufferAttribute = expectIndex(
      Uint16Array,
      [1, 65534, 0],
    );
    assert.notEqual(demoted, wide);
    assert.equal(demoted.version, wide.version + 1);

    const borrowedArray: Uint16Array = new Uint16Array([3, 4, 5]);
    demoted.array = borrowedArray;
    updateIndex([0, 1, 65534]);
    const fresh: THREE.BufferAttribute = expectIndex(
      Uint16Array,
      [0, 1, 65534],
    );
    assert.notEqual(fresh, demoted);
    assert.deepEqual(Array.from(borrowedArray), [3, 4, 5]);

    fresh.normalized = true;
    updateIndex([1, 65534, 0]);
    assert.notEqual(expectIndex(Uint16Array, [1, 65534, 0]), fresh);
    assert.deepEqual(Array.from(fresh.array), [0, 1, 65534]);

    const borrowed: THREE.BufferAttribute = new THREE.Uint16BufferAttribute(
      [3, 4, 5],
      1,
    );
    geometry.setIndex(borrowed);
    updateIndex([65534, 0, 1]);
    assert.notEqual(expectIndex(Uint16Array, [65534, 0, 1]), borrowed);
    assert.deepEqual(Array.from(borrowed.array), [3, 4, 5]);
    assert.equal(borrowed.version, 0);
  } finally {
    surface.dispose();
  }

  function updateIndex(indices: number[]): void {
    surface.update({ ...sample, mesh: { ...sample.mesh, indices } });
  }

  function expectIndex(
    type: typeof Uint16Array | typeof Uint32Array,
    values: number[],
  ): THREE.BufferAttribute {
    const index: THREE.BufferAttribute | null = geometry.getIndex();
    assert(index !== null);
    assert(index.array instanceof type);
    assert.equal(index.itemSize, 1);
    assert.equal(index.count, values.length);
    assert.equal(index.normalized, false);
    assert.equal(index.updateRanges.length, 0);
    assert.deepEqual(Array.from(index.array), values);
    return index;
  }
}
