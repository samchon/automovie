import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieRenderCollisionSource } from "../../scene/AutoMovieRenderCollisionSource";
import { KEY } from "./KEY";
import { TOPOLOGY } from "./TOPOLOGY";
import { bindCollisionInstances } from "./bindCollisionInstances";

describe("bindCollisionInstances", (): void => {
  test("records slot membership and prepares the shared geometry's topology reader", (): void => {
    const geometry: THREE.BufferGeometry = new THREE.BoxGeometry();
    const mesh: THREE.InstancedMesh = new THREE.InstancedMesh(geometry, new THREE.MeshBasicMaterial(), 3);
    const source: AutoMovieRenderCollisionSource.IInstances = { id: "crowd", region: "stand", slots: [0, 0, 1] };
    bindCollisionInstances(mesh, source);
    assert.deepEqual(mesh.userData[KEY], { kind: "instances", source });
    assert.equal(typeof Reflect.get(geometry, TOPOLOGY), "function");
  });

  test("keeps the first topology reader when a second batch shares the geometry", (): void => {
    const geometry: THREE.BufferGeometry = new THREE.BoxGeometry();
    const first: THREE.InstancedMesh = new THREE.InstancedMesh(geometry, new THREE.MeshBasicMaterial(), 1);
    const second: THREE.InstancedMesh = new THREE.InstancedMesh(geometry, new THREE.MeshBasicMaterial(), 1);
    bindCollisionInstances(first, { id: "a", slots: [0] });
    const reader: unknown = Reflect.get(geometry, TOPOLOGY);
    bindCollisionInstances(second, { id: "b", slots: [0] });
    assert.equal(Reflect.get(geometry, TOPOLOGY), reader);
    assert.equal(second.userData[KEY].source.id, "b");
  });
});
