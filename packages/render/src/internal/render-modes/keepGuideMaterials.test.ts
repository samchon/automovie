import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import { CLAY_PASS } from "../render-passes/CLAY_PASS";
import { FACES_PASS } from "../render-passes/FACES_PASS";
import { NORMAL_PASS } from "../render-passes/NORMAL_PASS";
import { DEPTH_PASS } from "../render-passes/DEPTH_PASS";
import { POSITION_PASS } from "../render-passes/POSITION_PASS";
import { overrideRenderModeMaterials } from "./overrideRenderModeMaterials";

test("shares equal coverage and refreshes an edited cutout without touching other slots", (): void => {
  const scene: THREE.Scene = new THREE.Scene();
  const plain: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
  const decal: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial({
    polygonOffset: true,
    polygonOffsetFactor: 2,
    polygonOffsetUnits: 1,
  });
  const cutout: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial({
    alphaTest: 0.25,
  });
  const materials: THREE.MeshBasicMaterial[] = [
    plain, plain.clone(), decal, decal.clone(), decal.clone(), cutout,
  ];
  materials[3]!.polygonOffsetFactor = -2;
  materials[4]!.polygonOffsetUnits = -1;
  const mesh: THREE.Mesh<THREE.BufferGeometry, THREE.Material[]> =
    new THREE.Mesh(new THREE.BufferGeometry(), materials);
  scene.add(mesh);
  function draw(): THREE.Material[] {
    const handle: IAutoMovieRenderModeHandle = NORMAL_PASS.apply(scene, {});
    try {
      const slots: THREE.Material[] = mesh.material;
      assert.equal(new Set(slots).size, 5);
      for (const [i, source] of materials.entries()) {
        const target: THREE.Material = slots[i]!;
        assert.equal(target.polygonOffset, source.polygonOffset);
        assert.equal(target.polygonOffsetFactor, source.polygonOffsetFactor);
        assert.equal(target.polygonOffsetUnits, source.polygonOffsetUnits);
        assert.equal(target.alphaTest, source.alphaTest);
        assert.equal(target.opacity, source.opacity);
      }
      return slots;
    } finally {
      handle.restore();
    }
  }
  try {
    const first: THREE.Material[] = draw();
    cutout.polygonOffset = true;
    cutout.polygonOffsetFactor = 3;
    cutout.polygonOffsetUnits = -1;
    cutout.alphaTest = 0.75;
    cutout.opacity = 0.8;
    const second: THREE.Material[] = draw();
    const repeated: THREE.Material[] = draw();
    for (let i: number = 0; i < second.length; ++i) {
      if (materials[i] !== cutout) assert.equal(first[i], second[i]);
      assert.equal(repeated[i], second[i]);
    }
  } finally {
    for (const material of materials) material.dispose();
    mesh.geometry.dispose();
  }
});

test("reuses one material per value pass until its settings change", (): void => {
  const scene: THREE.Scene = new THREE.Scene();
  const source: THREE.Material = new THREE.MeshBasicMaterial();
  const mesh: THREE.Mesh = new THREE.Mesh(new THREE.BufferGeometry(), source);
  scene.add(mesh);
  try {
    for (const pass of [DEPTH_PASS, POSITION_PASS]) {
      const live: Set<THREE.Material> = new Set();
      for (const period of [1, 2, 1]) {
        let previous: THREE.Material | undefined;
        for (let frame: number = 0; frame < 3; ++frame) {
          const handle: IAutoMovieRenderModeHandle = pass.apply(scene, {
            period, range: period === 1 ? "linear" : "inverse", near: 1, far: 10,
          });
          try {
            const made: THREE.Material | THREE.Material[] = mesh.material;
            assert(made instanceof THREE.ShaderMaterial);
            if (pass === POSITION_PASS)
              assert.equal(made.uniforms.period!.value, period);
            else assert.equal(made.uniforms.depthInverse!.value, period === 2);
            if (previous !== undefined) assert.equal(made, previous);
            else {
              live.add(made);
              made.addEventListener("dispose", (): void => {
                assert.ok(live.delete(made));
              });
            }
            previous = made;
          } finally {
            handle.restore();
          }
          assert.equal(live.size, 1);
          assert.ok(live.has(previous));
        }
      }
    }
  } finally {
    source.dispose();
    mesh.geometry.dispose();
  }
});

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
