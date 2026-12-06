import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieRenderCollisionSource } from "../../scene/AutoMovieRenderCollisionSource";
import { bindCollisionCord } from "./bindCollisionCord";
import { bindCollisionInstances } from "./bindCollisionInstances";
import { readBoundCollisionInstances } from "./readBoundCollisionInstances";

function batch(): THREE.InstancedMesh {
  return new THREE.InstancedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial(), 2);
}

describe("readBoundCollisionInstances", (): void => {
  test("reads the membership a generator bound", (): void => {
    const mesh: THREE.InstancedMesh = batch();
    const source: AutoMovieRenderCollisionSource.IInstances = { id: "crowd", slots: [0, 1] };
    bindCollisionInstances(mesh, source);
    assert.equal(readBoundCollisionInstances(mesh), source);
  });

  test("reads nothing from an unbound batch or one bound as a cord", (): void => {
    assert.equal(readBoundCollisionInstances(batch()), undefined);
    const cord: THREE.InstancedMesh = batch();
    bindCollisionCord(cord, { radius: 0.01, points: [] });
    assert.equal(readBoundCollisionInstances(cord), undefined);
  });
});
