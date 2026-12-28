import assert from "node:assert/strict";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { describe, test } from "vitest";
import * as THREE from "three";

import { AutoMovieRenderImportedModel } from "../../scene/mesh/AutoMovieRenderImportedModel";
import { mapImportedBones } from "./mapImportedBones";

describe("mapImportedBones", (): void => {
  function named(name: string, ...children: THREE.Object3D[]): THREE.Object3D {
    const node: THREE.Object3D = new THREE.Object3D();
    node.name = name;
    for (const child of children) node.add(child);
    return node;
  }

  function map(
    object: THREE.Object3D,
    slots: string[],
    jointOf?: (name: string) => string | undefined,
  ): Map<string, THREE.Object3D> {
    return mapImportedBones(object, slots, jointOf);
  }

  test("resolves loader names in scene order across duplicate rigs", async (): Promise<void> => {
    const loaded: GLTF = await new GLTFLoader().parseAsync(
      JSON.stringify({
        asset: { version: "2.0" },
        scenes: [{ nodes: [0, 1, 2] }],
        nodes: [{ name: "Root_Pivot" }, { name: "Root_Pivot" }, { name: "Boom_Tip" }],
      }),
      "",
    );
    const bones: Map<string, THREE.Object3D> = map(
      loaded.scene,
      ["rootPivot", "boomTip"],
    );
    assert.equal(bones.get("rootPivot"), loaded.scene.children[0]);
    assert.equal(bones.get("boomTip"), loaded.scene.children[2]);
  });

  test("matches exact names after case and separators are dropped without hidden rig aliases", (): void => {
    const base: THREE.Object3D = named("Base_Joint");
    const boom: THREE.Object3D = named("Crane_Boom");
    const tip: THREE.Object3D = named("TIP");
    const aliasOnly: THREE.Object3D = named("Pelvis");
    const bones: Map<string, THREE.Object3D> = map(
      named("root", base, boom, tip, aliasOnly),
      ["baseJoint", "craneBoom", "tip", "hips"],
    );
    assert.deepEqual([...bones.entries()], [
      ["baseJoint", base],
      ["craneBoom", boom],
      ["tip", tip],
    ]);
    // Without an explicit jointOf alias map, render never guesses humanoid aliases.
    assert.equal(bones.has("hips"), false);
  });

  test("applies caller-supplied jointOf aliases through the public mapBones export", (): void => {
    const aliases: ReadonlyMap<string, string> = new Map([
      ["J_Pivot_01", "turntable"],
      ["J_Arm_02", "jibArm"],
    ]);
    const pivot: THREE.Object3D = named("J_Pivot_01");
    const jib: THREE.Object3D = named("J_Arm_02");
    const root: THREE.Object3D = named("crane", pivot, jib);
    const bones: Map<string, THREE.Object3D> = AutoMovieRenderImportedModel.mapBones({
      object: root,
      slots: ["turntable", "jibArm"],
      jointOf: (name: string): string | undefined => aliases.get(name),
    });
    assert.deepEqual([...bones.entries()], [
      ["turntable", pivot],
      ["jibArm", jib],
    ]);
  });

  test("keeps the first traversed node and leaves unrequested slots out", (): void => {
    const primary: THREE.Object3D = named("Tail_Base");
    const secondary: THREE.Object3D = named("tailBase");
    const unused: THREE.Object3D = named("Ear_Left");
    const bones: Map<string, THREE.Object3D> = map(
      named("root", primary, secondary, unused),
      ["tailBase"],
    );
    assert.deepEqual([...bones.entries()], [["tailBase", primary]]);
    assert.equal(map(named("root", unused), ["tailBase"]).size, 0);
  });
});
