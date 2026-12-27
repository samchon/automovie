import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { readShadowExtents } from "./readShadowExtents";

/** The spheres that a fitted sun shadow stands on. */
describe("readShadowExtents", (): void => {
  /** A cube of side 2 at a place on X, whose sphere has the radius of its corner. */
  function box(x: number, casts: boolean, receives: boolean): THREE.Mesh {
    const mesh: THREE.Mesh = new THREE.Mesh(
      new THREE.BoxGeometry(2, 2, 2),
      new THREE.MeshBasicMaterial(),
    );
    mesh.position.x = x;
    mesh.castShadow = casts;
    mesh.receiveShadow = receives;
    return mesh;
  }
  function read(...objects: THREE.Object3D[]): ReturnType<typeof readShadowExtents> {
    const root: THREE.Scene = new THREE.Scene().add(...objects);
    root.updateMatrixWorld(true);
    return readShadowExtents(root);
  }
  function places(spheres: THREE.Sphere[] | null): number[] | undefined {
    return spheres?.map(({ center }: THREE.Sphere): number => center.x);
  }

  test("lists casters and receivers in scene order with their world spheres", (): void => {
    const hidden: THREE.Mesh = box(9, true, true);
    hidden.visible = false;
    const { casters, receivers } = read(
      box(5, true, false), box(1, true, true), hidden, box(3, false, true), box(7, false, false),
    );
    assert.deepEqual([places(casters), places(receivers)], [[5, 1], [1, 3]]);
    for (const { radius } of [...casters!, ...receivers!])
      assert.ok(Math.abs(radius - Math.sqrt(3)) < 1e-6);
  });

  test("has no extents of a role once one of its objects has no bounds that hold", (): void => {
    const unbounded: THREE.Mesh = box(2, true, false);
    unbounded.frustumCulled = false;
    const { casters, receivers } = read(box(1, true, true), unbounded, box(3, true, true));
    assert.equal(casters, null);
    assert.deepEqual(places(receivers), [1, 3]);
  });

  test("copies no list for a further object", (): void => {
    const iterate: PropertyDescriptor = Object.getOwnPropertyDescriptor(
      Array.prototype,
      Symbol.iterator,
    )!;
    /** The elements of every array that is spread or walked while the scene is read. */
    function copied(count: number): number {
      const root: THREE.Scene = new THREE.Scene().add(
        ...Array.from({ length: count }, (_, x): THREE.Mesh => box(x, true, true)),
      );
      root.updateMatrixWorld(true);
      let elements: number = 0;
      Object.defineProperty(Array.prototype, Symbol.iterator, {
        ...iterate,
        value: function (this: unknown[]): unknown {
          elements += this.length;
          return Reflect.apply(iterate.value, this, []);
        },
      });
      try {
        const { casters, receivers } = readShadowExtents(root);
        assert.deepEqual([casters?.length, receivers?.length], [count, count]);
      } finally {
        Object.defineProperty(Array.prototype, Symbol.iterator, iterate);
      }
      return elements;
    }
    assert.deepEqual([copied(45), copied(90)], [0, 0]);
  });
});
