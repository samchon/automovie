import assert from "node:assert/strict";
import { GLTFLoader, type GLTF } from "#three-addon/loaders/GLTFLoader";
import { describe, test } from "vitest";
import type { AutoMovieHumanoidBone } from "@automovie/interface";
import * as THREE from "three";

import { mapImportedHumanoidBones } from "./mapImportedHumanoidBones";

describe("mapImportedHumanoidBones", (): void => {
  function named(name: string, ...children: THREE.Object3D[]): THREE.Object3D {
    const node: THREE.Object3D = new THREE.Object3D();
    node.name = name;
    for (const child of children) node.add(child);
    return node;
  }

  function map(
    object: THREE.Object3D,
    slots: AutoMovieHumanoidBone[],
  ): Map<AutoMovieHumanoidBone, THREE.Object3D> {
    return mapImportedHumanoidBones(object, slots);
  }

  test("resolves loader names in scene order across duplicate rigs", async (): Promise<void> => {
    const loaded: GLTF = await new GLTFLoader().parseAsync(
      JSON.stringify({
        asset: { version: "2.0" },
        scenes: [{ nodes: [0, 1, 2] }],
        nodes: [{ name: "Pelvis" }, { name: "Pelvis" }, { name: "Jaw" }],
      }),
      "",
    );
    const bones: Map<AutoMovieHumanoidBone, THREE.Object3D> = map(
      loaded.scene,
      ["hips", "jaw"],
    );
    assert.equal(bones.get("hips"), loaded.scene.children[0]);
    assert.equal(bones.get("jaw"), loaded.scene.children[2]);
  });

  test("matches exact names after case, Mixamo prefix and separators are dropped", (): void => {
    const hips: THREE.Object3D = named("mixamorig:Hips");
    const upper: THREE.Object3D = named("Left_Upper_Arm");
    const chest: THREE.Object3D = named("CHEST");
    const bones = map(named("root", hips, upper, chest), ["hips", "leftUpperArm", "chest"]);
    assert.deepEqual([...bones.entries()], [
      ["hips", hips],
      ["leftUpperArm", upper],
      ["chest", chest],
    ]);
  });

  test("maps Blender, Mixamo and Unreal aliases to their normalized slot", (): void => {
    const cases: readonly (readonly [string, AutoMovieHumanoidBone])[] = [
      ["Pelvis", "hips"],
      ["LeftForeArm", "leftLowerArm"],
      ["mixamorig:RightUpLeg", "rightUpperLeg"],
      ["spine_01", "spine"],
      ["Spine2", "upperChest"],
    ];
    for (const [name, slot] of cases) {
      const node: THREE.Object3D = named(name);
      assert.equal(map(named("root", node), [slot]).get(slot), node, name);
    }
  });

  test("keeps the first traversed node and leaves unrequested slots out", (): void => {
    const body: THREE.Object3D = named("mixamorig:Hips");
    const clothing: THREE.Object3D = named("mixamorigHips");
    const head: THREE.Object3D = named("Head");
    const bones = map(named("root", body, clothing, head), ["hips"]);
    assert.deepEqual([...bones.entries()], [["hips", body]]);
    assert.equal(map(named("root", head), ["hips"]).size, 0);
  });
});
