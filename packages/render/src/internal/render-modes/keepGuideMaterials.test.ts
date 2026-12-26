import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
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
