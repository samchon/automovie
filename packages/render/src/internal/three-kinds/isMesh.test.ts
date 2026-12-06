import * as THREE from "three";
import { LineSegments2 } from "#three-addon/lines/LineSegments2";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isMesh } from "./isMesh";

describe("isMesh", (): void => {
  test("recognizes a mesh and every mesh subclass three flags", (): void => {
    for (const object of [
      new THREE.Mesh(),
      new THREE.SkinnedMesh(),
      new THREE.InstancedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial(), 1),
      new LineSegments2(),
    ])
      assert.equal(isMesh(object), true, object.type);
  });

  test("rejects objects that draw without being meshes", (): void => {
    for (const object of [new THREE.Object3D(), new THREE.Line(), new THREE.Points(), new THREE.Sprite(), new THREE.Group()])
      assert.equal(isMesh(object), false, object.type);
  });
});
