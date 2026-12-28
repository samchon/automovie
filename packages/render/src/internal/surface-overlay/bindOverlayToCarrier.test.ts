import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test, vi } from "vitest";

import type { IOwnedResource } from "../scene-assembly/IOwnedResource";
import { bindOverlayToCarrier } from "./bindOverlayToCarrier";

describe("bindOverlayToCarrier", (): void => {
  test("shares the carrier instanceMatrix without copying and preserves it on overlay disposal", (): void => {
    const carrierGeometry: THREE.BoxGeometry = new THREE.BoxGeometry(1, 1, 1);
    const overlayGeometry: THREE.PlaneGeometry = new THREE.PlaneGeometry(1, 1);
    const carrierMaterial: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const overlayMaterial: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const carrier: THREE.InstancedMesh = new THREE.InstancedMesh(
      carrierGeometry,
      carrierMaterial,
      16,
    );
    const m: THREE.Matrix4 = new THREE.Matrix4().makeTranslation(3, 4, 5);
    carrier.setMatrixAt(0, m);
    carrier.instanceMatrix.needsUpdate = true;

    const owned: IOwnedResource[] = [];
    const overlay = bindOverlayToCarrier(
      carrier,
      overlayGeometry,
      overlayMaterial,
      { castShadow: false, receiveShadow: false },
      (resource): void => {
        owned.push(resource);
      },
    );
    assert.ok(overlay instanceof THREE.InstancedMesh);

    assert.equal(overlay.instanceMatrix, carrier.instanceMatrix);
    const updated: THREE.Matrix4 = new THREE.Matrix4().makeTranslation(7, 8, 9);
    carrier.setMatrixAt(1, updated);
    carrier.instanceMatrix.needsUpdate = true;
    overlay.updateMatrixWorld(true);
    assert.equal(overlay.instanceMatrix, carrier.instanceMatrix);
    const read: THREE.Matrix4 = new THREE.Matrix4();
    overlay.getMatrixAt(1, read);
    assert.deepEqual(read.elements, updated.elements);

    const disposeCarrierMatrix = vi.spyOn(carrier.instanceMatrix, "dispose");
    try {
      for (const resource of owned) resource.dispose();
      assert.equal(disposeCarrierMatrix.mock.calls.length, 0);
    } finally {
      disposeCarrierMatrix.mockRestore();
      carrier.dispose();
      carrierGeometry.dispose();
      overlayGeometry.dispose();
      carrierMaterial.dispose();
      overlayMaterial.dispose();
    }
  });
});
