import assert from "node:assert/strict";
import { test } from "vitest";
import * as THREE from "three";

import { createDefaultRenderMaterial } from "./createDefaultRenderMaterial";

test("makes a fresh matte light-grey standard material", () => {
  const material: THREE.MeshStandardMaterial = createDefaultRenderMaterial();
  assert.ok(material instanceof THREE.MeshStandardMaterial);
  assert.deepEqual(material.color.toArray(), [0.8, 0.8, 0.8]);
  assert.equal(material.metalness, 0);
  assert.equal(material.roughness, 0.9);
  assert.notEqual(createDefaultRenderMaterial(), material);
});
