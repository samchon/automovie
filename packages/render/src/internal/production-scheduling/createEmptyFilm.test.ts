import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createEmptyFilm } from "./createEmptyFilm";

describe("createEmptyFilm", (): void => {
  test("keeps the timing and builds an empty scene with a neutral background and camera", async (): Promise<void> => {
    const film = createEmptyFilm({ fps: 24, durationSeconds: 2, width: 800, height: 400 });
    assert.deepEqual([film.fps, film.durationSeconds, film.width, film.height], [24, 2, 800, 400]);
    const production = await film.create();
    assert.equal(production.scene.children.length, 0);
    assert.ok(production.scene.background instanceof THREE.Color);
    assert.equal(production.scene.background.getHex(), 0x17202c);
    const camera: THREE.PerspectiveCamera = production.camera;
    assert.deepEqual([camera.fov, camera.aspect, camera.near, camera.far], [45, 2, 0.1, 100]);
    assert.deepEqual(camera.position.toArray(), [0, 1.5, 5]);
    // Looking at (0, 1, 0) from (0, 1.5, 5) points along (0, -0.5, -5).
    const forward: THREE.Vector3 = camera.getWorldDirection(new THREE.Vector3());
    const expected: THREE.Vector3 = new THREE.Vector3(0, -0.5, -5).normalize();
    assert.ok(forward.distanceTo(expected) < 1e-12);
  });

  test("defaults the aspect to 16:9 and gives each create its own scene", async (): Promise<void> => {
    const film = createEmptyFilm({ fps: 30, durationSeconds: 1 });
    const [a, b] = await Promise.all([film.create(), film.create()]);
    assert.notEqual(a.scene, b.scene);
    assert.equal(a.camera.aspect, 1280 / 720);
  });

  test("clears the scene on dispose", async (): Promise<void> => {
    const production = await createEmptyFilm({ fps: 30, durationSeconds: 1 }).create();
    production.scene.add(new THREE.Object3D());
    production.dispose();
    assert.equal(production.scene.children.length, 0);
  });
});
