import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { keepsVertices } from "./keepsVertices";

test("keeps the vertices of stock materials without displacement", () => {
  assert.equal(keepsVertices(new THREE.MeshBasicMaterial()), true);
  assert.equal(keepsVertices([new THREE.MeshStandardMaterial(), new THREE.MeshLambertMaterial()]), true);
});

test("refuses shader materials, compile or render hooks and displacement", () => {
  assert.equal(keepsVertices(new THREE.ShaderMaterial()), false);
  const compiled: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
  compiled.onBeforeCompile = (): void => {};
  assert.equal(keepsVertices(compiled), false);
  const rendered: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
  rendered.onBeforeRender = (): void => {};
  assert.equal(keepsVertices(rendered), false);
  const displaced: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({ displacementMap: new THREE.Texture() });
  assert.equal(keepsVertices([new THREE.MeshBasicMaterial(), displaced]), false);
});
