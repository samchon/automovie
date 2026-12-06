import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createDefaultRenderMaterial } from "./createDefaultRenderMaterial";

test("makes a fresh matte light-grey standard material", () => {
  const material: THREE.MeshStandardMaterial = createDefaultRenderMaterial();
  assert.ok(material instanceof THREE.MeshStandardMaterial);
  assert.deepEqual(material.color.toArray(), [0.8, 0.8, 0.8]);
  assert.equal(material.metalness, 0);
  assert.equal(material.roughness, 0.9);
  assert.notEqual(createDefaultRenderMaterial(), material);
});
