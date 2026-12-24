import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { readImportedBones } from "./readImportedBones";

describe("readImportedBones", (): void => {
  // Names alone would pick the first node, which the inspection did not choose.
  const decoy: THREE.Object3D = new THREE.Object3D();
  decoy.name = "Hips";
  const hips: THREE.Object3D = new THREE.Object3D();
  hips.name = "joint 7";
  const spine: THREE.Object3D = new THREE.Object3D();
  const root: THREE.Object3D = new THREE.Object3D().add(decoy, hips.add(spine));
  const files: Map<THREE.Object3D, number> = new Map([[decoy, 0], [hips, 7], [spine, 8]]);
  function nodeOf(object: THREE.Object3D): number | undefined {
    return files.get(object);
  }

  test("binds inspected slots by file node and reads no name", (): void => {
    const bones: Map<string, THREE.Object3D> = readImportedBones({
      object: root,
      slots: ["hips", "spine", "head"],
      inspected: { joints: [{ joint: "hips", node: 7 }, { joint: "spine", node: 8 }, { joint: "head", node: 9 }], nodeOf },
    });
    // Node 9 was never loaded.
    assert.deepEqual([...bones.keys()], ["hips", "spine"]);
    assert.equal(bones.get("hips"), hips);
    assert.equal(bones.get("spine"), spine);
  });

  test("leaves unrequested slots out and reads names without an inspection", (): void => {
    assert.equal(readImportedBones({ object: root, slots: ["spine"], inspected: { joints: [{ joint: "hips", node: 7 }], nodeOf } }).size, 0);
    assert.equal(readImportedBones({ object: root, slots: ["hips"] }).get("hips"), decoy);
  });
});
