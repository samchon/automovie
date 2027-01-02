import type { IAutoMovieSemanticMask } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieRenderSemanticMask } from "../../scene/viewer/AutoMovieRenderSemanticMask";
import { sceneFixture } from "../test/engine/sceneFixture";
import { applySceneSemanticMask } from "./applySceneSemanticMask";

describe("applySceneSemanticMask", (): void => {
  test("releases retired mask slots independently of a sibling's shared material", () => {
    const scene = new THREE.Scene();
    const crowd = new THREE.Group();
    crowd.name = "crowd";
    scene.add(crowd);
    const geometry = new THREE.BoxGeometry();
    const shared = new THREE.MeshBasicMaterial();
    const replacement = shared.clone();
    const batch = () => {
      const mesh = new THREE.InstancedMesh(geometry, shared, 1);
      mesh.userData.automovieSlots = [0];
      mesh.setColorAt(0, new THREE.Color(0x112233));
      crowd.add(mesh);
      return mesh;
    };
    const first = batch();
    const second = batch();
    const last = batch();
    const mask: IAutoMovieSemanticMask = {
      version: 3, protocol: "automovie.semantic-mask.v3", background: "#000000",
      unaddressed: [], digest: "crowd",
      entries: [
        { id: "crowd", kind: "population", label: null, color: "#112233", owner: null, nodes: ["crowd"], slot: null },
        { id: "member", kind: "population", label: null, color: "#00FF00", owner: "crowd", nodes: [],
          slot: { population: "crowd", index: 0 } },
      ],
    };
    const retired = new Map<THREE.InstancedBufferAttribute, number>();
    function draw(): THREE.InstancedBufferAttribute[] {
      const beauty = crowd.children.map((mesh) => (mesh as THREE.InstancedMesh).instanceColor);
      const handle = AutoMovieRenderSemanticMask.apply({ scene, design: { ...sceneFixture(), nodes: [] }, mask });
      try {
        return crowd.children.map((mesh, i) => {
          const color = (mesh as THREE.InstancedMesh).instanceColor;
          assert.ok(color && color !== beauty[i]);
          assert.deepEqual(Array.from(color.array), [0, 1, 0]);
          if (!retired.has(color)) {
            retired.set(color, 0);
            color.addEventListener("dispose", () => { retired.set(color, retired.get(color)! + 1); });
          }
          assert.equal(retired.get(color), 0);
          return color;
        });
      } finally {
        handle.restore();
        crowd.children.forEach((mesh, i) => assert.equal((mesh as THREE.InstancedMesh).instanceColor, beauty[i]));
      }
    }
    try {
      const original = draw();
      first.removeFromParent();
      first.dispose();
      first.dispose();
      assert.equal(retired.get(original[0]!), 1);
      assert.equal(retired.get(original[1]!), 0);
      second.material = replacement;
      const current = draw();
      assert.notEqual(current[0], original[1]);
      assert.equal(retired.get(original[1]!), 1);
      assert.equal(current[1], original[2]);
      const repeated = draw();
      assert.equal(repeated[0], current[0]);
      assert.equal(repeated[1], current[1]);
      shared.dispose();
      assert.equal(retired.get(current[1]!), 1);
      assert.equal(retired.get(current[0]!), 0);
      replacement.dispose();
      second.dispose();
      last.dispose();
      for (const count of retired.values()) assert.equal(count, 1);
    } finally {
      second.dispose();
      last.dispose();
      geometry.dispose();
      shared.dispose();
      replacement.dispose();
    }
  });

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
