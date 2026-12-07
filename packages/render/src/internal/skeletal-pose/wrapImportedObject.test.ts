import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { wrapImportedObject } from "./wrapImportedObject";

describe("wrapImportedObject", (): void => {
  test("holds the imported object in a group named for it", (): void => {
    const object: THREE.Object3D = new THREE.Object3D();
    object.name = "hero";
    const group: THREE.Group = wrapImportedObject(object);
    assert.equal(group.name, "hero:runtime");
    assert.deepEqual(group.children, [object]);
    assert.equal(object.parent, group);
  });

  test("names the group imported when the object has no name", (): void => {
    assert.equal(wrapImportedObject(new THREE.Object3D()).name, "imported");
  });
});
