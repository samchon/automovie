import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieRenderCollisionSource } from "../../scene/AutoMovieRenderCollisionSource";
import { bindCollisionCord } from "./bindCollisionCord";
import { bindCollisionInstances } from "./bindCollisionInstances";
import { readBoundCollisionCord } from "./readBoundCollisionCord";

describe("readBoundCollisionCord", (): void => {
  test("reads the cord a generator bound", (): void => {
    const object: THREE.Object3D = new THREE.Object3D();
    const cord: AutoMovieRenderCollisionSource.ICord = { radius: 0.01, points: [0, 0, 0, 0, 1, 0] };
    bindCollisionCord(object, cord);
    assert.equal(readBoundCollisionCord(object), cord);
  });

  test("reads nothing from an unbound object, a cleared one or an instance binding", (): void => {
    assert.equal(readBoundCollisionCord(new THREE.Object3D()), undefined);
    const cleared: THREE.Object3D = new THREE.Object3D();
    bindCollisionCord(cleared, { radius: 0.01, points: [] });
    bindCollisionCord(cleared, null);
    assert.equal(readBoundCollisionCord(cleared), undefined);
    const batch: THREE.InstancedMesh = new THREE.InstancedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial(), 1);
    bindCollisionInstances(batch, { id: "crowd", slots: [0] });
    assert.equal(readBoundCollisionCord(batch), undefined);
  });
});
