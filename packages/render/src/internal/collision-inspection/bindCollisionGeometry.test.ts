import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { bindCollisionGeometry } from "./bindCollisionGeometry";
import type { IBoundGeometry } from "./IBoundGeometry";
import type { ICollisionTopology } from "./ICollisionTopology";
import { readCollisionTopology } from "./readCollisionTopology";

describe("bindCollisionGeometry", (): void => {
  test("reuses the cached triangles across a second bind", (): void => {
    const geometry: IBoundGeometry = new THREE.BoxGeometry();
    bindCollisionGeometry(geometry);
    const cached: ICollisionTopology | null = readCollisionTopology(geometry);
    assert.equal(cached?.triangles.length, 36);
    bindCollisionGeometry(geometry);
    assert.equal(readCollisionTopology(geometry), cached);
  });

  test("keeps the triangles when the vertices alone move", (): void => {
    const geometry: IBoundGeometry = new THREE.BoxGeometry();
    bindCollisionGeometry(geometry);
    const before: ICollisionTopology | null = readCollisionTopology(geometry);
    geometry.translate(0, 2, 0);
    const after: ICollisionTopology | null = readCollisionTopology(geometry);
    assert.notEqual(after, before);
    assert.equal(after?.triangles, before?.triangles);
    assert.equal(after?.bounds.max.y, 2.5);
  });

  test("leaves a frozen geometry unbound", (): void => {
    const geometry: IBoundGeometry = Object.preventExtensions(new THREE.BoxGeometry());
    bindCollisionGeometry(geometry);
    assert.notEqual(readCollisionTopology(geometry), readCollisionTopology(geometry));
  });
});
