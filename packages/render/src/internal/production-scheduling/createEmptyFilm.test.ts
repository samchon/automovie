import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import { createEmptyFilm } from "./createEmptyFilm";

test("fits the camera once to what is put into an empty film, whatever its size and place", async (): Promise<void> => {
  const tops: number[] = [];
  for (const size of [0.02, 200]) {
    const film: IAutoMovieRenderFilmProduction = await createEmptyFilm({ durationSeconds: 1, fps: 24 }).create();
    film.seek(0);
    assert.deepEqual(film.camera.position.toArray(), [0, 0, 0]);
    const box: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(size, size, size));
    box.position.set(500, 40, -900);
    film.scene.add(box);
    film.seek(0);
    const top: THREE.Vector3 = new THREE.Vector3(500, 40 + size / 2, -900 + size / 2).project(film.camera);
    assert.ok(Math.abs(top.x) < 1e-6 && Math.abs(top.z) < 1);
    tops.push(top.y);
    const placed: number[] = film.camera.position.toArray();
    box.position.x += size;
    film.seek(0.5);
    assert.deepEqual(film.camera.position.toArray(), placed);
    film.dispose();
  }
  for (const top of tops) assert.ok(Math.abs(top - 0.8) < 1e-3);
});
