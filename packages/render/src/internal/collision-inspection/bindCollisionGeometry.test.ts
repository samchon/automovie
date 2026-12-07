import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { bindCollisionGeometry } from "./bindCollisionGeometry";
import type { IBoundGeometry } from "./IBoundGeometry";
import { TOPOLOGY } from "./TOPOLOGY";

describe("bindCollisionGeometry", (): void => {
  test("attaches one reader and keeps it on a second bind", (): void => {
    const geometry: IBoundGeometry = new THREE.BoxGeometry();
    bindCollisionGeometry(geometry);
    const reader = geometry[TOPOLOGY];
    assert.equal(typeof reader, "function");
    bindCollisionGeometry(geometry);
    assert.equal(geometry[TOPOLOGY], reader);
  });

  test("leaves a frozen geometry unbound", (): void => {
    const geometry: IBoundGeometry = Object.preventExtensions(new THREE.BoxGeometry());
    bindCollisionGeometry(geometry);
    assert.equal(geometry[TOPOLOGY], undefined);
  });
});
