import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderFormationClip } from "../../scene/formation/IAutoMovieRenderFormationClip";
import type { IAutoMovieRenderFormationClipTake } from "../../scene/formation/IAutoMovieRenderFormationClipTake";
import { listCrowdBoneBatches } from "./listCrowdBoneBatches";

describe("listCrowdBoneBatches", (): void => {
  test("produces finite bone endpoints on tiny negative turns and caches one matrix lookup per distinct part", (): void => {
    const parts: number = 3;
    const samples: number = 2;
    const rawMatrices: Float32Array = new Float32Array(parts * 3 * samples * 4);
    for (let part: number = 0; part < parts; ++part) {
      for (let sample: number = 0; sample < samples; ++sample) {
        const tx: number = (part + 1) * 10 + sample;
        const ty: number = (part + 1) * 20 + sample * 2;
        const tz: number = (part + 1) * 30 + sample * 3;
        const rows: readonly (readonly [number, number, number, number])[] = [
          [1, 0, 0, tx],
          [0, 1, 0, ty],
          [0, 0, 1, tz],
        ];
        for (let r: number = 0; r < 3; ++r) {
          const base: number = (part * 3 + r) * samples * 4 + sample * 4;
          rawMatrices[base] = rows[r]![0];
          rawMatrices[base + 1] = rows[r]![1];
          rawMatrices[base + 2] = rows[r]![2];
          rawMatrices[base + 3] = rows[r]![3];
        }
      }
    }

    let matrixReads: number = 0;
    const trackedMatrices: Float32Array = new Proxy(rawMatrices, {
      get(target: Float32Array, prop: string | symbol, receiver: unknown): unknown {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) ++matrixReads;
        return Reflect.get(target, prop, receiver);
      },
    });

    const walk: IAutoMovieRenderFormationClipTake = {
      motion: "walk",
      samples,
      once: false,
      strideMeters: 1,
      periodSeconds: 1,
      matrices: trackedMatrices,
      texture: new THREE.DataTexture(),
    };
    const clip: IAutoMovieRenderFormationClip = {
      names: ["hips", "spine", "head"],
      takes: new Map([["walk", walk]]),
      fallback: walk,
      active: walk,
      bones: [
        { parent: 0, child: 1, from: [0, 0, 0], to: [1, 0, 0] },
        { parent: 1, child: 2, from: [0, 1, 0], to: [0, 0, 1] },
        { parent: 0, child: 2, from: [0, 0, 0], to: [0, 0, 0] },
      ],
      uniforms: {
        automovieCycleTexture: { value: walk.texture },
        automovieCycleSamples: { value: samples },
        automovieCycleOnce: { value: 0 },
        automovieCycleRows: { value: parts * 3 },
        automovieCycleAdvance: { value: 0 },
        // Radius = 1, negative turn = -Number.EPSILON / 4 -> tiny negative loop position.
        automovieCycleTurn: { value: -Number.EPSILON / 4 },
      },
    };

    const geom: THREE.BufferGeometry = new THREE.BoxGeometry(1, 1, 1);
    const mesh: THREE.InstancedMesh = new THREE.InstancedMesh(
      geom,
      new THREE.MeshBasicMaterial(),
      1,
    );
    mesh.setMatrixAt(0, new THREE.Matrix4().makeTranslation(1, 0, 0));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.updateMatrixWorld(true);
    mesh.userData.automovieFormationClip = clip;

    const scene: THREE.Scene = new THREE.Scene();
    scene.add(mesh);
    scene.updateMatrixWorld(true);

    const material: THREE.LineBasicMaterial = new THREE.LineBasicMaterial();
    const batches = listCrowdBoneBatches(scene, material, new Map());
    assert.equal(batches.length, 1);
    batches[0]!.update();

    const posAttr = batches[0]!.lines.geometry.getAttribute(
      "position",
    ) as THREE.BufferAttribute;
    const coords: number[] = Array.from(posAttr.array as Float32Array);
    assert.ok(coords.every((v: number): boolean => v > -Infinity && v < Infinity));
    // Member translation (1,0,0) + sample 0 part transforms:
    // part 0: (+10,+20,+30), part 1: (+20,+40,+60), part 2: (+30,+60,+90)
    assert.deepEqual(coords, [
      11, 20, 30, 22, 40, 60,
      21, 41, 60, 31, 60, 91,
      11, 20, 30, 31, 60, 90,
    ]);
    // 3 bones reference 6 endpoints across 3 distinct parts:
    // rowCache performs 1 sampleFormationClipMatrix lookup per distinct part (3 * 24 = 72 reads, not 6 * 24 = 144).
    assert.equal(matrixReads, 3 * 24);

    geom.dispose();
    material.dispose();
    batches[0]!.lines.geometry.dispose();
  });
});
