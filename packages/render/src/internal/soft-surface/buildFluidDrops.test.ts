import type {
  IAutoMovieFluidDrops,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderFluidDropsObject } from "../../scene/geometry/IAutoMovieRenderFluidDropsObject";
import { buildFluidDrops } from "./buildFluidDrops";

describe("buildFluidDrops", (): void => {
  function sample(
    step: number,
    size: number,
    positions: readonly IAutoMovieVector3[],
  ): IAutoMovieFluidDrops {
    return {
      step,
      time: step / 8,
      particles: positions.map((position: IAutoMovieVector3, index: number) => ({
        emitter: "jet",
        index,
        position,
        ageRatio: (index + 1) / 8,
        size,
      })),
    };
  }

  /** Each drop's corners lie half a diameter from its place, and it has its age. */
  function assertDrops(
    built: IAutoMovieRenderFluidDropsObject,
    drops: IAutoMovieFluidDrops,
  ): void {
    assert.equal(built.count(), drops.particles.length);
    const corners: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
      built.object.geometry.getAttribute("position");
    const placement: THREE.Matrix4 = new THREE.Matrix4();
    const corner: THREE.Vector3 = new THREE.Vector3();
    drops.particles.forEach((particle, index: number): void => {
      assert.equal(
        built.object.geometry.getAttribute("aAge").getX(index),
        particle.ageRatio,
      );
      built.object.getMatrixAt(index, placement);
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
    const first: IAutoMovieFluidDrops = sample(2, 0.02, [
      { x: 1, y: 2, z: 3 },
    ]);
    const drops: IAutoMovieRenderFluidDropsObject = buildFluidDrops({
      sample: first,
    });
    assertDrops(drops, first);
    // 180 triangles meet in 92 corners, some twice along the seam of the texture places.
    const { index, attributes: { position } } = drops.object.geometry;
    assert.equal(index!.count, 540);
    assert.ok(position!.count >= 92 && position!.count < 130, `${position!.count} corners`);

    // More drops than the storage held, then fewer, then none.
    const more: IAutoMovieFluidDrops = sample(3, 0.1, [
      { x: -4, y: 0, z: 0 },
      { x: 6, y: 1, z: 0 },
      { x: 0, y: 8, z: -7 },
    ]);
    drops.update(more);
    assertDrops(drops, more);
    const sphere: THREE.Sphere = drops.object.boundingSphere!;
    for (const { position } of more.particles)
      assert.ok(sphere.containsPoint(new THREE.Vector3().copy(position)));

    const fewer: IAutoMovieFluidDrops = sample(4, 0.1, [
      { x: 0, y: 1, z: 0 },
    ]);
    drops.update(fewer);
    assertDrops(drops, fewer);
    // Below-capacity update publishes partial GPU ranges covering only active drops.
    assert.deepEqual(drops.object.instanceMatrix.updateRanges, [{ start: 0, count: 16 }]);
    assert.deepEqual(
      (drops.object.geometry.getAttribute("aAge") as THREE.BufferAttribute).updateRanges,
      [{ start: 0, count: 1 }],
    );
    drops.update(sample(5, 0.1, []));
    assert.deepEqual([drops.count(), drops.object.visible], [0, false]);
    drops.dispose();
  });

  test("disposes its default material but not a supplied one", (): void => {
    function disposals(material: THREE.Material): () => number {
      let count: number = 0;
      material.addEventListener("dispose", (): void => {
        ++count;
      });
      return (): number => count;
    }
    const shown: IAutoMovieFluidDrops = sample(0, 0.02, [
      { x: 0, y: 0, z: 0 },
    ]);
    const supplied: THREE.Material = new THREE.MeshBasicMaterial();
    const borrowed: () => number = disposals(supplied);
    buildFluidDrops({ sample: shown, material: supplied }).dispose();
    assert.equal(borrowed(), 0);

    const drops: IAutoMovieRenderFluidDropsObject = buildFluidDrops({
      sample: shown,
    });
    const material: THREE.Material | THREE.Material[] = drops.object.material;
    assert.ok(!Array.isArray(material));
    const own: () => number = disposals(material);
    drops.dispose();
    assert.equal(own(), 1);
  });
});
