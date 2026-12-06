import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isNonMeshRenderable } from "./isNonMeshRenderable";

describe("isNonMeshRenderable", (): void => {
  test("accepts lines, points and sprites", (): void => {
    assert.equal(isNonMeshRenderable(new THREE.Line()), true);
    assert.equal(isNonMeshRenderable(new THREE.LineSegments()), true);
    assert.equal(isNonMeshRenderable(new THREE.Points()), true);
    assert.equal(isNonMeshRenderable(new THREE.Sprite()), true);
  });

  test("refuses meshes and plain groups", (): void => {
    assert.equal(isNonMeshRenderable(new THREE.Mesh()), false);
    assert.equal(isNonMeshRenderable(new THREE.Group()), false);
  });
});
