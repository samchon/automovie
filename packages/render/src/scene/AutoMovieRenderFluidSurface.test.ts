import type {
  IAutoMovieFluidSpraySample,
  IAutoMovieFluidSurface,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";

import { nclose } from "../../../../test/src/support/numeric/nclose";
import { vclose } from "../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../test/src/support/unit";
import {
  AutoMovieRenderFluidSurface,
  type IAutoMovieRenderFluidSprayObject,
  type IAutoMovieRenderFluidSurfaceObject,
} from "../index";

describe("AutoMovieRenderFluidSurface", (): void => {
  test("reuses fluid index buffers when position count and width are compatible", (): void => {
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
  });

  test("match the native Three culling sphere across spray uploads", (): void => {
    function createSample(
      step: number,
      positions: readonly IAutoMovieVector3[],
    ): IAutoMovieFluidSpraySample {
      return {
        step,
        time: step / 8,
        particles: positions.map((position, index) => ({
          spray: "jet",
          index,
          position,
          ageRatio: 0.5,
          size: 0.02,
        })),
      };
    }

    const spread: IAutoMovieFluidSpraySample = createSample(2, [
      { x: -4.2000002, y: -3.10000005, z: 0.1 },
      { x: 6.3, y: -3.1, z: 0.2 },
      { x: 0, y: 8.2, z: 1.1 },
      { x: 0, y: 1.2, z: -7.3 },
    ]);
    const shifted: IAutoMovieFluidSpraySample = createSample(
      3,
      spread.particles.map(
        ({ position }): IAutoMovieVector3 => ({
          x: position.x + 7.7,
          y: position.y - 9.3,
          z: position.z + 0.6,
        }),
      ),
    );
    const dry: IAutoMovieFluidSpraySample = createSample(4, []);
    const spray: IAutoMovieRenderFluidSprayObject =
      AutoMovieRenderFluidSurface.buildSprayObject({ sample: spread });
    const geometry: THREE.BufferGeometry = spray.object.geometry;
    const sphere: THREE.Sphere | null = geometry.boundingSphere;
    const native: THREE.BufferGeometry = new THREE.BufferGeometry();
    try {
      assert(sphere !== null);
      expectFrame(spread);
      for (const sample of [shifted, dry, { ...dry, step: 5 }, spread]) {
        spray.update(sample);
        expectFrame(sample);
      }

      const borrowedStorage: Float32Array = new Float32Array(16).fill(9);
      const borrowed: THREE.InterleavedBufferAttribute =
        new THREE.InterleavedBufferAttribute(
          new THREE.InterleavedBuffer(borrowedStorage, 4),
          3,
          0,
        );
      geometry.setAttribute("position", borrowed);
      spray.update(shifted);
      assert.notEqual(geometry.getAttribute("position"), borrowed);
      assert(borrowedStorage.every((value: number): boolean => value === 9));
      expectFrame(shifted);

      const morph: THREE.BufferAttribute[] = [
        new THREE.Float32BufferAttribute(
          [30, 0, 0, 0, 40, 0, 0, 0, -50, 0, 0, 0],
          3,
        ),
      ];
      geometry.morphAttributes.position = morph;
      native.morphAttributes.position = morph;
      for (const relative of [false, true]) {
        geometry.morphTargetsRelative = relative;
        native.morphTargetsRelative = relative;
        spray.update(spread);
        expectFrame(spread);
      }
      delete geometry.morphAttributes.position;
      delete native.morphAttributes.position;

      geometry.setIndex([0]);
      native.setIndex([0]);
      spray.update(spread);
      assert.equal(geometry.getIndex()?.count, 1);
      expectFrame(spread);
      geometry.setIndex(null);
      native.setIndex(null);

      const signed: IAutoMovieFluidSpraySample = createSample(0, [
        { x: -0, y: 0, z: -0 },
      ]);
      spray.update(signed);
      expectFrame(signed);
      assert(Object.is(sphere.center.x, -0) && Object.is(sphere.center.z, -0));
    } finally {
      native.dispose();
      spray.dispose();
    }

    function expectFrame(sample: IAutoMovieFluidSpraySample): void {
      native.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(
          sample.particles.flatMap(({ position }): number[] => [
            position.x,
            position.y,
            position.z,
          ]),
          3,
        ),
      );
      native.computeBoundingSphere();
      const expected: THREE.Sphere | null = native.boundingSphere;
      assert(sphere !== null && expected !== null);
      assert.equal(geometry.boundingSphere, sphere);
      assert(vclose(sphere.center, expected.center, 0));
      assert(nclose(sphere.radius, expected.radius, 0));
      assert.equal(spray.count(), sample.particles.length);
      assert.equal(spray.object.visible, sample.particles.length > 0);
      assert.equal(spray.object.userData.step, sample.step);
    }
  });
});
