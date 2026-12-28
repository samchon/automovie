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

  test("reads each scene child once for both shadow roles", (): void => {
    for (const count of [45, 90]) {
      const root = new THREE.Scene();
      const expected: number[] = Array.from({ length: count }, (_, i) => i);
      root.add(...expected.map((x) => box(x, true, true)));
      root.updateMatrixWorld(true);
      const reads = new Array<number>(count).fill(0);
      root.children = new Proxy(root.children, {
        get(target, key, receiver) {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++reads[Number(key)]!;
          return Reflect.get(target, key, receiver);
        },
      });
      const { casters, receivers } = readShadowExtents(root);
      assert.deepEqual(places(casters), expected);
      assert.deepEqual(places(receivers), expected);
      assert.ok(reads.every((n) => n <= 1), reads.join());
    }
  });
});
