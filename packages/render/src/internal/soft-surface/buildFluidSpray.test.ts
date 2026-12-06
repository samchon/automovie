import type { IAutoMovieFluidSpraySample, IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { buildFluidSpray } from "./buildFluidSpray";

describe("buildFluidSpray", (): void => {
  function sample(step: number, positions: readonly IAutoMovieVector3[]): IAutoMovieFluidSpraySample {
    return {
      step,
      time: step / 8,
      particles: positions.map((position: IAutoMovieVector3, index: number) => ({
        spray: "jet",
        index,
        position,
        ageRatio: 0.5,
        size: 0.02,
      })),
    };
  }

  // Separate extrema per axis, with coordinates Float32 rounds.
  const spread: IAutoMovieFluidSpraySample = sample(2, [
    { x: -4.2000002, y: -3.10000005, z: 0.1 },
    { x: 6.3, y: -3.1, z: 0.2 },
    { x: 0, y: 8.2, z: 1.1 },
    { x: 0, y: 1.2, z: -7.3 },
  ]);
  const shifted: IAutoMovieFluidSpraySample = sample(
    3,
    spread.particles.map(({ position }) => ({ x: position.x + 7.7, y: position.y - 9.3, z: position.z + 0.6 })),
  );

  /** Three's own culling sphere for a sample's Float32 positions. */
  function native(drawn: IAutoMovieFluidSpraySample, configure?: (geometry: THREE.BufferGeometry) => void): THREE.Sphere {
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(drawn.particles.flatMap(({ position }) => [position.x, position.y, position.z]), 3),
    );
    configure?.(geometry);
    geometry.computeBoundingSphere();
    const { boundingSphere } = geometry;
    assert.ok(boundingSphere !== null);
    return boundingSphere;
  }

  function assertSphere(actual: THREE.Sphere | null, expected: THREE.Sphere, name: string): void {
    assert.ok(actual !== null, name);
    assert.deepEqual([...actual.center.toArray(), actual.radius], [...expected.center.toArray(), expected.radius], name);
  }

  test("keeps three.js's exact culling sphere in one object across packed uploads", (): void => {
    const spray = buildFluidSpray({ sample: spread });
    const sphere: THREE.Sphere | null = spray.object.geometry.boundingSphere;
    assertSphere(sphere, native(spread), "first");
    // Moved, emptied, emptied again and sought back to an earlier step.
    for (const next of [shifted, sample(4, []), sample(5, []), spread]) {
      spray.update(next);
      assert.equal(spray.object.geometry.boundingSphere, sphere, `step ${next.step}`);
      assertSphere(sphere, native(next), `step ${next.step}`);
      assert.equal(spray.count(), next.particles.length);
      assert.equal(spray.object.visible, next.particles.length > 0);
      assert.equal(spray.object.userData.step, next.step);
    }
    spray.dispose();
  });

  test("keeps the sign of a zero centre as three.js does", (): void => {
    const spray = buildFluidSpray({ sample: sample(0, [{ x: -0, y: 0, z: -0 }]) });
    const center: THREE.Vector3 | undefined = spray.object.geometry.boundingSphere?.center;
    assert.ok(Object.is(center?.x, -0) && Object.is(center?.y, 0) && Object.is(center?.z, -0));
    spray.dispose();
  });

  test("leaves an unpacked layout's sphere to three.js", (): void => {
    const spray = buildFluidSpray({ sample: spread });
    const geometry: THREE.BufferGeometry = spray.object.geometry;
    const morph: THREE.BufferAttribute[] = [
      new THREE.Float32BufferAttribute([30, 0, 0, 0, 40, 0, 0, 0, -50, 0, 0, 0], 3),
    ];
    geometry.morphAttributes.position = morph;
    for (const relative of [false, true]) {
      geometry.morphTargetsRelative = relative;
      spray.update(spread);
      assertSphere(
        geometry.boundingSphere,
        native(spread, (reference: THREE.BufferGeometry): void => {
          reference.morphAttributes.position = morph;
          reference.morphTargetsRelative = relative;
        }),
        `morph relative ${relative}`,
      );
    }
    delete geometry.morphAttributes.position;
    geometry.setIndex([0]);
    spray.update(spread);
    assertSphere(geometry.boundingSphere, native(spread, (reference) => reference.setIndex([0])), "indexed");
    spray.dispose();
  });

  test("disposes its default material but not a supplied one", (): void => {
    const supplied: THREE.PointsMaterial = new THREE.PointsMaterial();
    let suppliedDisposed: number = 0;
    supplied.addEventListener("dispose", (): void => {
      ++suppliedDisposed;
    });
    buildFluidSpray({ sample: spread, material: supplied }).dispose();
    assert.equal(suppliedDisposed, 0);
    const owned = buildFluidSpray({ sample: spread });
    let ownedDisposed: number = 0;
    const material: THREE.Material | THREE.Material[] = owned.object.material;
    assert.ok(!Array.isArray(material));
    material.addEventListener("dispose", (): void => {
      ++ownedDisposed;
    });
    owned.dispose();
    assert.equal(ownedDisposed, 1);
  });
});
