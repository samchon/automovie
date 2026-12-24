import type {
  IAutoMovieFluidSpraySample,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderFluidSprayObject } from "../../scene/geometry/IAutoMovieRenderFluidSprayObject";
import { buildFluidSpray } from "./buildFluidSpray";

describe("buildFluidSpray", (): void => {
  function sample(
    step: number,
    size: number,
    positions: readonly IAutoMovieVector3[],
  ): IAutoMovieFluidSpraySample {
    return {
      step,
      time: step / 8,
      particles: positions.map((position: IAutoMovieVector3, index: number) => ({
        spray: "jet",
        index,
        position,
        ageRatio: (index + 1) / 8,
        size,
      })),
    };
  }

  /** Each drop's corners lie half a diameter from its place, and it has its age. */
  function assertDrops(
    spray: IAutoMovieRenderFluidSprayObject,
    drops: IAutoMovieFluidSpraySample,
  ): void {
    assert.equal(spray.count(), drops.particles.length);
    const corners: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
      spray.object.geometry.getAttribute("position");
    const placement: THREE.Matrix4 = new THREE.Matrix4();
    const corner: THREE.Vector3 = new THREE.Vector3();
    drops.particles.forEach((particle, index: number): void => {
      assert.equal(
        spray.object.geometry.getAttribute("aAge").getX(index),
        particle.ageRatio,
      );
      spray.object.getMatrixAt(index, placement);
      const place: THREE.Vector3 = new THREE.Vector3().copy(particle.position);
      for (let i: number = 0; i < corners.count; ++i) {
        const radius: number = corner
          .fromBufferAttribute(corners, i)
          .applyMatrix4(placement)
          .distanceTo(place);
        assert.ok(Math.abs(radius - particle.size / 2) < 1e-6, `${index}: ${radius}`);
      }
    });
  }

  test("draws each drop at its place with its declared diameter", (): void => {
    const first: IAutoMovieFluidSpraySample = sample(2, 0.02, [
      { x: 1, y: 2, z: 3 },
    ]);
    const spray: IAutoMovieRenderFluidSprayObject = buildFluidSpray({
      sample: first,
    });
    assertDrops(spray, first);

    // More drops than the storage held, then fewer, then none.
    const more: IAutoMovieFluidSpraySample = sample(3, 0.1, [
      { x: -4, y: 0, z: 0 },
      { x: 6, y: 1, z: 0 },
      { x: 0, y: 8, z: -7 },
    ]);
    spray.update(more);
    assertDrops(spray, more);
    const sphere: THREE.Sphere = spray.object.boundingSphere!;
    for (const { position } of more.particles)
      assert.ok(sphere.containsPoint(new THREE.Vector3().copy(position)));

    const fewer: IAutoMovieFluidSpraySample = sample(4, 0.1, [
      { x: 0, y: 1, z: 0 },
    ]);
    spray.update(fewer);
    assertDrops(spray, fewer);
    spray.update(sample(5, 0.1, []));
    assert.deepEqual([spray.count(), spray.object.visible], [0, false]);
    spray.dispose();
  });

  test("disposes its default material but not a supplied one", (): void => {
    function disposals(material: THREE.Material): () => number {
      let count: number = 0;
      material.addEventListener("dispose", (): void => {
        ++count;
      });
      return (): number => count;
    }
    const shown: IAutoMovieFluidSpraySample = sample(0, 0.02, [
      { x: 0, y: 0, z: 0 },
    ]);
    const supplied: THREE.Material = new THREE.MeshBasicMaterial();
    const borrowed: () => number = disposals(supplied);
    buildFluidSpray({ sample: shown, material: supplied }).dispose();
    assert.equal(borrowed(), 0);

    const spray: IAutoMovieRenderFluidSprayObject = buildFluidSpray({
      sample: shown,
    });
    const material: THREE.Material | THREE.Material[] = spray.object.material;
    assert.ok(!Array.isArray(material));
    const own: () => number = disposals(material);
    spray.dispose();
    assert.equal(own(), 1);
  });
});
