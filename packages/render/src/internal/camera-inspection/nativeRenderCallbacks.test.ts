import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nativeRenderCallbacks } from "./nativeRenderCallbacks";

test("knows an object with the stock render callbacks", () => {
  assert.equal(nativeRenderCallbacks(new THREE.Mesh()), true);
});

test("refuses an object that hooks before or after rendering", () => {
  const before: THREE.Mesh = new THREE.Mesh();
  before.onBeforeRender = (): void => {};
  assert.equal(nativeRenderCallbacks(before), false);
  const after: THREE.Mesh = new THREE.Mesh();
  after.onAfterRender = (): void => {};
  assert.equal(nativeRenderCallbacks(after), false);
});
