import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { bindCollisionGeometry } from "./bindCollisionGeometry";
import { readCollisionTopology } from "./readCollisionTopology";

describe("readCollisionTopology", (): void => {
  /** Float32 rounding of the icosahedron's 0.1 m vertices. */
  const BOUND_TOLERANCE: number = 1e-7;

  test("reads a closed mesh's drawn triangles and rest bounds", (): void => {
    const geometry: THREE.BufferGeometry = new THREE.IcosahedronGeometry(0.1, 1);
    const topology = readCollisionTopology(geometry);
    assert.ok(topology !== null);
    assert.equal(topology.closed, true);
    assert.equal(topology.triangles.length, geometry.getAttribute("position").count);
    assert.ok(Math.abs(topology.bounds.max.x - 0.1) <= BOUND_TOLERANCE);
    assert.equal(readCollisionTopology(new THREE.BufferGeometry()), null);
  });

  test("reads an unbound geometry afresh on every call", (): void => {
    const geometry: THREE.BufferGeometry = new THREE.IcosahedronGeometry(0.1, 1);
    assert.notEqual(readCollisionTopology(geometry), readCollisionTopology(geometry));
  });

  test("reuses a bound geometry's reading until its range or buffer version changes", (): void => {
    const geometry: THREE.BufferGeometry = new THREE.IcosahedronGeometry(0.1, 1);
    bindCollisionGeometry(geometry);
    const first = readCollisionTopology(geometry);
    assert.equal(readCollisionTopology(geometry), first);

    const triangles: number = geometry.getAttribute("position").count / 3;
    geometry.setDrawRange(0, 3 * Math.floor(triangles / 2));
    const half = readCollisionTopology(geometry);
    assert.notEqual(half, first);
    assert.equal(half?.closed, false);

    geometry.setDrawRange(0, Infinity);
    const whole = readCollisionTopology(geometry);
    const positions = geometry.getAttribute("position");
    assert.ok(positions instanceof THREE.BufferAttribute);
    for (let i: number = 0; i < positions.count; ++i) positions.setX(i, positions.getX(i) + 0.4);
    // An edit the buffer's version does not announce is not read.
    const unannounced = readCollisionTopology(geometry);
    assert.equal(unannounced, whole);
    assert.ok(unannounced !== null);
    assert.ok(Math.abs(unannounced.bounds.max.x - 0.1) <= BOUND_TOLERANCE);
    positions.needsUpdate = true;
    const moved = readCollisionTopology(geometry);
    assert.notEqual(moved, unannounced);
    assert.ok(moved !== null);
    assert.ok(Math.abs(moved.bounds.max.x - 0.5) <= BOUND_TOLERANCE);
  });
});
