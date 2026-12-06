import * as THREE from "three";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { readDisplayedBox } from "./readDisplayedBox";
import { readRigidDisplayedBox } from "./readRigidDisplayedBox";

describe("readRigidDisplayedBox", (): void => {
  test("reads a stock box geometry's bounds from its stock reading", (): void => {
    const box: THREE.Box3 | null = readRigidDisplayedBox(new THREE.BoxGeometry(2, 4, 6));
    assert.ok(box?.equals(new THREE.Box3(new THREE.Vector3(-1, -2, -3), new THREE.Vector3(1, 2, 3))));
  });

  test("reads a box that is not the stock geometry through its displayed corners", (): void => {
    const box: THREE.Box3 | null = readRigidDisplayedBox(new THREE.BoxGeometry(2, 4, 6).toNonIndexed());
    assert.ok(box?.equals(new THREE.Box3(new THREE.Vector3(-1, -2, -3), new THREE.Vector3(1, 2, 3))));
  });

  test("reads no box for a geometry that is not a box", (): void => {
    assert.equal(readRigidDisplayedBox(new THREE.SphereGeometry(1, 6, 4)), null);
    assert.equal(readRigidDisplayedBox(new THREE.BufferGeometry()), null);
  });
});
