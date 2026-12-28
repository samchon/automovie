import type { IAutoMovieSemanticMask } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { sceneFixture } from "../test/engine/sceneFixture";
import { applySceneSemanticMask } from "./applySceneSemanticMask";

describe("applySceneSemanticMask", (): void => {
  test("swaps a cached mask instanceColor buffer without mutating or re-uploading beauty colors", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const crowd: THREE.Group = new THREE.Group();
    crowd.name = "population:crowd";
    const geometry: THREE.BoxGeometry = new THREE.BoxGeometry(1, 1, 1);
    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const instanced: THREE.InstancedMesh = new THREE.InstancedMesh(geometry, material, 8);
    instanced.userData.automovieSlots = [0, 1, 2, 3, 4, 5, 6, 7];
    const beautyColor: THREE.Color = new THREE.Color(0x336699);
    for (let i: number = 0; i < 8; ++i) instanced.setColorAt(i, beautyColor);
    const beautyAttr: THREE.InstancedBufferAttribute = instanced.instanceColor!;
    const beautySnapshot: Float32Array = Float32Array.from(beautyAttr.array);
    const beautyVersion: number = beautyAttr.version;
    crowd.add(instanced);
    scene.add(crowd);

    const mask: IAutoMovieSemanticMask = {
      version: 3,
      protocol: "automovie.semantic-mask.v3",
      background: "#000000",
      unaddressed: [],
      digest: "test-digest",
      entries: [
        {
          id: "crowd",
          kind: "population",
          label: null,
          color: "#112233",
          owner: null,
          nodes: ["population:crowd"],
          slot: null,
        },
        ...Array.from({ length: 8 }, (_, index) => ({
          id: `crowd/${index}`,
          kind: "population",
          label: null,
          color: `#${((index + 1) * 17).toString(16).padStart(2, "0")}4488`,
          owner: "crowd",
          nodes: [],
          slot: { population: "crowd", index },
        })),
      ],
    };
    const design = { ...sceneFixture(), nodes: [] };

    const first = applySceneSemanticMask({ scene, design, mask });
    const maskAttr: THREE.InstancedBufferAttribute | null = instanced.instanceColor;
    assert.ok(maskAttr !== null && maskAttr !== beautyAttr);
    assert.equal(beautyAttr.version, beautyVersion);
    assert.deepEqual(beautyAttr.array, beautySnapshot);
    const maskVersion: number = maskAttr.version;
    first.restore();
    assert.equal(instanced.instanceColor, beautyAttr);
    assert.equal(beautyAttr.version, beautyVersion);
    assert.deepEqual(beautyAttr.array, beautySnapshot);

    const second = applySceneSemanticMask({ scene, design, mask });
    assert.equal(instanced.instanceColor, maskAttr);
    assert.equal(maskAttr.version, maskVersion);
    second.restore();
    assert.equal(instanced.instanceColor, beautyAttr);
    assert.equal(beautyAttr.version, beautyVersion);

    material.dispose();
    geometry.dispose();
    instanced.dispose();
  });
});
