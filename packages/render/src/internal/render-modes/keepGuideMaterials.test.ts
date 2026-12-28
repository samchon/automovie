import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import { CLAY_PASS } from "../render-passes/CLAY_PASS";
import { FACES_PASS } from "../render-passes/FACES_PASS";
import { NORMAL_PASS } from "../render-passes/NORMAL_PASS";
import { overrideRenderModeMaterials } from "./overrideRenderModeMaterials";

test("a pass drawn picture after picture never lets go of its last material before the next stands", (): void => {
  const wall: THREE.Material = new THREE.MeshBasicMaterial();
  const floor: THREE.Material = new THREE.MeshBasicMaterial();
  const scene: THREE.Scene = new THREE.Scene();
  scene.add(new THREE.Mesh(new THREE.BufferGeometry(), wall), new THREE.Mesh(new THREE.BufferGeometry(), [wall, floor]));
  /** Three keeps a program as long as one of its materials, which is what these counts stand for. */
  const alive: Record<string, number> = { normal: 0, clay: 0 };
  function picture(mode: string): void {
    const before: number = alive[mode]!;
    const pass: IAutoMovieRenderModeHandle = overrideRenderModeMaterials(scene, mode, (): THREE.Material => {
      ++alive[mode]!;
      const made: THREE.Material = new THREE.MeshNormalMaterial();
      made.addEventListener("dispose", (): void => void --alive[mode]!);
      return made;
    });
    assert.equal(alive[mode], before + 3);
    pass.restore();
    assert.equal(alive[mode], 3);
  }
  for (let frame: number = 0; frame < 4; ++frame) {
    picture("normal");
    picture("clay");
  }
  assert.deepEqual(alive, { normal: 3, clay: 3 });
  // The scene ends with its materials, and one that goes later finds nothing left to do.
  floor.dispose();
  assert.deepEqual(alive, { normal: 0, clay: 0 });
  wall.dispose();
  assert.deepEqual(alive, { normal: 0, clay: 0 });
  picture("normal");
});

test("reuses guide override materials across frames for pure guide passes and disposes them with originals", (): void => {
  const wall: THREE.Material = new THREE.MeshBasicMaterial();
  const floor: THREE.Material = new THREE.MeshBasicMaterial();
  const meshA: THREE.Mesh = new THREE.Mesh(new THREE.BufferGeometry(), wall);
  const meshB: THREE.Mesh = new THREE.Mesh(new THREE.BufferGeometry(), [wall, floor]);
  const scene: THREE.Scene = new THREE.Scene();
  scene.add(meshA, meshB);

  for (const pass of [NORMAL_PASS, CLAY_PASS, FACES_PASS]) {
    const first = pass.apply(scene, {});
    const firstMatA: THREE.Material | THREE.Material[] = meshA.material;
    const firstMatB: THREE.Material | THREE.Material[] = meshB.material;
    let disposedCount: number = 0;
    const watched: Set<THREE.Material> = new Set(
      [firstMatA, ...(Array.isArray(firstMatB) ? firstMatB : [firstMatB])] as THREE.Material[],
    );
    for (const mat of watched)
      mat.addEventListener("dispose", (): void => {
        ++disposedCount;
      });
    first.restore();
    assert.equal(disposedCount, 0);

    for (let frame: number = 0; frame < 3; ++frame) {
      const next = pass.apply(scene, {});
      assert.equal(meshA.material, firstMatA);
      assert.deepEqual(meshB.material, firstMatB);
      next.restore();
      assert.equal(disposedCount, 0);
    }

    wall.dispose();
    floor.dispose();
    assert.equal(disposedCount, watched.size);
  }
});
