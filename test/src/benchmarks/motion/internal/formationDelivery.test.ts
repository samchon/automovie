import assert from "node:assert/strict";
import * as THREE from "three";
import { WebGLAttributes } from "three/src/renderers/webgl/WebGLAttributes.js";
import { test } from "vitest";

import { formationBindings } from "./formationBindings.ts";
import { formationDelivery } from "./formationDelivery.ts";

test("the frame witness detects PBR, pixels and draw state even when material identities stay fixed", () => {
  const pixels = new Uint8Array([18, 0, 0, 255]);
  const texture = new THREE.DataTexture(pixels, 1, 1);
  const paint = new THREE.MeshPhysicalMaterial({ map: texture });
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), paint, 1);
  const read = () => formationBindings([mesh]).bindingsHash;
  try {
    const changes = new Set([read()]);
    for (const change of [
      () => { paint.color.g = 0.75; },
      () => { paint.emissive.r = 0.25; },
      () => { paint.metalness = 0.5; },
      () => { paint.roughness = 0.125; },
      () => { paint.transmission = 0.75; },
      () => { pixels[0] = 0; },
      () => { mesh.castShadow = true; },
      () => { mesh.visible = false; },
    ]) {
      change();
      const changed = read();
      assert.ok(!changes.has(changed));
      changes.add(changed);
    }
  } finally {
    mesh.dispose();
    mesh.geometry.dispose();
    paint.dispose();
    texture.dispose();
  }
});

test("the frame witness distinguishes image aliases, material sharing and instance overrides", () => {
  const geometry = new THREE.BoxGeometry();
  const image = new THREE.Texture();
  const copy = image.clone();
  const first = new THREE.MeshBasicMaterial({ map: image });
  const second = new THREE.MeshBasicMaterial({ map: copy });
  const a = new THREE.InstancedMesh(geometry, first, 1);
  const b = new THREE.InstancedMesh(geometry, second, 1);
  const read = () => formationBindings([a, b]);
  try {
    const shared = read();
    assert.equal(shared.images, 1);
    assert.equal(shared.materials, 2);
    copy.source = new THREE.TextureSource(image.source.data);
    assert.equal(read().images, 2);
    assert.notEqual(read().bindingsHash, shared.bindingsHash);
    copy.source = image.source;
    assert.deepEqual(read(), shared);
    b.material = first;
    assert.equal(read().materials, 1);
    assert.notEqual(read().bindingsHash, shared.bindingsHash);
    b.material = second;
    b.setColorAt(0, new THREE.Color(0x112233));
    assert.notEqual(read().bindingsHash, shared.bindingsHash);
  } finally {
    a.dispose();
    b.dispose();
    first.dispose();
    second.dispose();
    image.dispose();
    copy.dispose();
    geometry.dispose();
  }
});

test.each([1, 12, 100, 300])("delivers one edited matrix among %i through two shared tiers", (count) => {
  const geometry = new THREE.BoxGeometry();
  const material = new THREE.MeshBasicMaterial();
  const near = new THREE.InstancedMesh(geometry, material, count);
  const far = new THREE.InstancedMesh(geometry, material, count);
  const shared = near.instanceMatrix;
  far.instanceMatrix = shared;
  const host = formationDelivery(WebGLAttributes, [near, far]);
  const full = count * 64;
  const slot = Math.floor(count / 2);
  try {
    host.submit();
    host.submit();
    assert.deepEqual(host.stats(), {
      bytes: full, calls: 1, peak: full, retained: full, buffers: 1, allocated: 1, freed: 0,
    });
    const before = host.snapshot();
    near.visible = false;
    far.visible = false;
    near.setMatrixAt(slot, new THREE.Matrix4().makeTranslation(-3, 1, 0));
    shared.addUpdateRange(slot * 16, 16);
    shared.needsUpdate = true;
    host.submit();
    assert.equal(host.stats().calls, 1);
    assert.deepEqual(shared.updateRanges, [{ start: 16 * slot, count: 16 }]);
    far.visible = true;
    host.submit();
    assert.deepEqual(shared.updateRanges, []);
    near.visible = true;
    host.submit();
    assert.notEqual(host.snapshot(), before);
    assert.equal(host.stats().bytes, full + 64);
    assert.equal(host.stats().calls, 2);
    near.setMatrixAt(slot, new THREE.Matrix4());
    // An omitted dirty flag must be detected from the actual destination.
    assert.throws(() => host.snapshot(), assert.AssertionError);
    shared.addUpdateRange(slot * 16, 16);
    shared.needsUpdate = true;
    host.submit();
    assert.equal(host.snapshot(), before);
  } finally {
    near.dispose();
    far.dispose();
    geometry.dispose();
    material.dispose();
  }
  assert.deepEqual(host.stats(), {
    bytes: full + 128, calls: 3, peak: full, retained: 0, buffers: 0, allocated: 1, freed: 1,
  });
});
