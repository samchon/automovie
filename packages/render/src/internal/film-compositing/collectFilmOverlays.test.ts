import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { collectFilmOverlays } from "./collectFilmOverlays";

describe("collectFilmOverlays", (): void => {
  test("collects drawn objects whose every material skips tone mapping, with their layer masks", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const label: THREE.Mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(),
      new THREE.MeshBasicMaterial({ toneMapped: false }),
    );
    label.layers.mask = 6;
    const lit: THREE.Mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(),
      new THREE.MeshBasicMaterial(),
    );
    const mixed: THREE.Mesh = new THREE.Mesh(new THREE.PlaneGeometry(), [
      new THREE.MeshBasicMaterial({ toneMapped: false }),
      new THREE.MeshBasicMaterial(),
    ]);
    const hidden: THREE.Mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(),
      new THREE.MeshBasicMaterial({ toneMapped: false }),
    );
    hidden.layers.mask = 0;
    const parent: THREE.Object3D = new THREE.Object3D();
    parent.layers.mask = 1 << 31;
    mixed.layers.mask = 1 << 29;
    parent.add(mixed);
    scene.add(label, lit, parent, hidden);
    const { masks, used } = collectFilmOverlays(scene);
    assert.deepEqual([...masks], [[label, 6]]);
    // The layers of the scene, the lit mesh, the parent and its child, not of the label.
    assert.equal(used, 1 | (1 << 31) | (1 << 29));
  });

  test("collects nothing from a scene of lit objects", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    scene.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial()));
    assert.equal(collectFilmOverlays(scene).masks.size, 0);
  });
});
