import * as THREE from "three";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieRenderSkinnedMesh } from "../skeletal-pose/AutoMovieRenderSkinnedMesh";
import { isSkinnedMesh } from "./isSkinnedMesh";

describe("isSkinnedMesh", (): void => {
  test("recognizes three's skinned mesh and this package's subclass", (): void => {
    assert.equal(isSkinnedMesh(new THREE.SkinnedMesh()), true);
    assert.equal(isSkinnedMesh(new AutoMovieRenderSkinnedMesh()), true);
  });

  test("rejects a plain or instanced mesh and a bone", (): void => {
    for (const object of [
      new THREE.Mesh(),
      new THREE.InstancedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial(), 1),
      new THREE.Bone(),
    ])
      assert.equal(isSkinnedMesh(object), false, object.type);
  });
});
