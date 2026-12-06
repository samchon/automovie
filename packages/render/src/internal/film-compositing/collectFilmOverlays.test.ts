import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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
    scene.add(label, lit, mixed, hidden);
    assert.deepEqual([...collectFilmOverlays(scene)], [[label, 6]]);
  });

  test("collects nothing from a scene of lit objects", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    scene.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial()));
    assert.equal(collectFilmOverlays(scene).size, 0);
  });
});
