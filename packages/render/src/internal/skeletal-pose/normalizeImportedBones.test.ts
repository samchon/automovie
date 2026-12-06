import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { normalizeImportedBones } from "./normalizeImportedBones";

describe("normalizeImportedBones", (): void => {
  test("maps nothing without a bone table", (): void => {
    assert.equal(normalizeImportedBones(undefined).size, 0);
  });

  test("keeps the humanoid slots that name a node and drops unknown names and empty slots", (): void => {
    const hips: THREE.Object3D = new THREE.Object3D();
    const arm: THREE.Object3D = new THREE.Object3D();
    const bones = normalizeImportedBones({
      hips,
      leftUpperArm: arm,
      tail: new THREE.Object3D(),
      head: null,
      neck: undefined,
    } as never);
    assert.deepEqual([...bones.keys()], ["hips", "leftUpperArm"]);
    assert.equal(bones.get("hips"), hips);
    assert.equal(bones.get("leftUpperArm"), arm);
  });
});
