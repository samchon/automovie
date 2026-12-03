import type {
  IAutoMovieFluidSpraySample,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieRenderFluidSurface,
  type IAutoMovieRenderFluidSprayObject,
} from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";

import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * Match the native Three culling sphere across spray uploads.
 *
 * Scenarios:
 *
 * 1. A cloud with separate axis extrema and Float32 rounding changes to a
 *    translated cloud with the same count, then empties and seeks backwards.
 * 2. An external interleaved position buffer is replaced without changing
 *    its storage. Absolute and relative morph positions use native bounds.
 * 3. An empty sample stays hidden and a signed-zero point keeps native sign.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the culling sphere, shape and seek changes, borrowed position storage, morphs and signed zero.
 * @evidence contracts/development/testing.md#behavioral-verification Builds and updates Render's public spray object with typed in-memory particles. Observes the geometry's sphere, visibility, particle count and caller-supplied buffers through Three.
 * @evidence contracts/development/testing.md#independent-expectations Three's native computeBoundingSphere on a separate Float32 position attribute supplies exact centres and radii. Distinct extrema on different points make the farthest-point radius different from the box-corner radius.
 */
export function test_render_scene_fluid_surface_spray_bounds(): void {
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
}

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
