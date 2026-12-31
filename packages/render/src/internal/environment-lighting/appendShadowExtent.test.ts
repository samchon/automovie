import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import type { IShadowExtents } from "./IShadowExtents";
import { appendShadowExtent } from "./appendShadowExtent";

test.each(["casters", "receivers"] as const)("appends %s without reading or replacing prior spheres", (role): void => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry());
  mesh.castShadow = role === "casters";
  mesh.receiveShadow = role === "receivers";
  for (const count of [45, 90]) {
    let reads: number = 0;
    const list = new Proxy<THREE.Sphere[]>([], {
      get(target, key, receiver) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(target, key, receiver);
      },
    });
    const extents: IShadowExtents = { casters: [], receivers: [] };
    extents[role] = list;
    for (let i: number = 0; i < count; ++i) {
      mesh.matrixWorld.makeTranslation(i, 0, 0);
      appendShadowExtent(extents, mesh);
    }
    assert.equal(extents[role], list);
    assert.equal(reads, 0);
    assert.equal(list.length, count);
    // The former spread on each append must cross this same boundary.
    const copied = [...list, new THREE.Sphere()];
    assert.equal(reads, count);
    assert.equal(copied.length, count + 1);
    assert.deepEqual(list.map(({ center }) => center.x), Array.from({ length: count }, (_, i) => i));
  }
});
