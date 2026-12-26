import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import type { IProbeSurface } from "./IProbeSurface";
import { collectProbeSurfaces } from "./collectProbeSurfaces";
import { measureProbeRange } from "./measureProbeRange";

/** A closed room 4 m wide with a prop, all sizes times `scale`. */
function room(scale: number): THREE.Scene {
  const scene: THREE.Scene = new THREE.Scene();
  scene.add(new THREE.Mesh(new THREE.BoxGeometry(4, 4, 4)));
  const props: THREE.InstancedMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.2, 0.2, 0.2),
    new THREE.MeshBasicMaterial(),
    1,
  );
  props.setMatrixAt(0, new THREE.Matrix4().makeTranslation(1, 0, 0));
  scene.add(props);
  scene.scale.setScalar(scale);
  scene.updateMatrixWorld(true);
  return scene;
}

test("a probe's range follows the scene at every size", (): void => {
  for (const scale of [1e-3, 1, 1e3]) {
    const surfaces: readonly IProbeSurface[] = collectProbeSurfaces(
      room(scale),
      new THREE.Layers(),
    );
    const { near, far } = measureProbeRange(surfaces, new THREE.Vector3());
    // The prop's face is 0.9 m away, the room's corners 2 sqrt(3) m.
    assert.ok(Math.abs(near / scale - 0.9 / Math.sqrt(3)) < 1e-6);
    assert.ok(Math.abs(far / scale - 2 * Math.sqrt(3)) < 1e-6);
    const wall = measureProbeRange(
      surfaces,
      new THREE.Vector3(-1.5 * scale, 0, 0),
    );
    assert.ok(Math.abs(wall.near / scale - 0.5 / Math.sqrt(3)) < 1e-6);
  }
});

test("the triangles of a surface are placed once for all probes", (): void => {
  const [room_] = collectProbeSurfaces(room(1), new THREE.Layers());
  assert.equal(room_!.triangles(), room_!.triangles());
});

test("a surface through the probe and an empty layer leave a usable range", (): void => {
  const scene: THREE.Scene = room(1);
  const at = measureProbeRange(
    collectProbeSurfaces(scene, new THREE.Layers()),
    new THREE.Vector3(2, 0, 0),
  );
  assert.equal(at.near, at.far / 2 ** 16);
  const other: THREE.Layers = new THREE.Layers();
  other.set(3);
  const empty = measureProbeRange(
    collectProbeSurfaces(scene, other),
    new THREE.Vector3(),
  );
  assert.ok(empty.near > 0 && empty.far > empty.near);
});
