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
        ageRatio: 0.5,
        size,
      })),
    };
  }

  /** The box the drawn drops fill in the scene. */
  function drawn(spray: IAutoMovieRenderFluidSprayObject): THREE.Box3 {
    return new THREE.Box3().setFromObject(spray.object);
  }

  function assertBox(
    actual: THREE.Box3,
    min: readonly number[],
    max: readonly number[],
  ): void {
    [...actual.min.toArray(), ...actual.max.toArray()].forEach(
      (value: number, index: number): void =>
        assert.ok(Math.abs(value - [...min, ...max][index]!) < 1e-5),
    );
  }

  test("draws each drop at its place with its declared diameter", (): void => {
    const spray: IAutoMovieRenderFluidSprayObject = buildFluidSpray({
      sample: sample(2, 0.02, [{ x: 1, y: 2, z: 3 }]),
    });
    assertBox(drawn(spray), [0.99, 1.99, 2.99], [1.01, 2.01, 3.01]);

    // More drops than the storage held, then fewer, then none.
    spray.update(
      sample(3, 0.1, [
        { x: -4, y: 0, z: 0 },
        { x: 6, y: 1, z: 0 },
        { x: 0, y: 8, z: -7 },
      ]),
    );
    assert.equal(spray.count(), 3);
    assertBox(drawn(spray), [-4.05, -0.05, -7.05], [6.05, 8.05, 0.05]);
    const sphere: THREE.Sphere = spray.object.boundingSphere!;
    assert.ok(sphere.containsPoint(new THREE.Vector3(6, 1, 0)));

    spray.update(sample(4, 0.1, [{ x: 0, y: 1, z: 0 }]));
    assertBox(drawn(spray), [-0.05, 0.95, -0.05], [0.05, 1.05, 0.05]);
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
