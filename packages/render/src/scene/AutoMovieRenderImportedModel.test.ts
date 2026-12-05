import * as THREE from "three";

import { assert, test } from "../../../../test/src/support/unit";
import { AutoMovieRenderImportedModel } from "../index";

test("maps requested humanoid slots to imported rig nodes", (): void => {
  function named(name: string): THREE.Object3D {
    const node: THREE.Object3D = new THREE.Object3D();
    node.name = name;
    return node;
  }
  const root: THREE.Group = new THREE.Group();
  const hips: THREE.Object3D = named("mixamorig:Hips");
  const upper: THREE.Object3D = named("Left_Upper_Arm");
  const fore: THREE.Object3D = named("LeftForeArm");
  const twin: THREE.Object3D = named("mixamorigHips");
  const unwanted: THREE.Object3D = named("Head");
  root.add(hips, upper, fore, twin, unwanted);
  const bones = AutoMovieRenderImportedModel.mapHumanoidBones({
    object: root,
    slots: ["hips", "leftUpperArm", "leftLowerArm"],
  });
  assert.deepEqual(
    [...bones.keys()],
    ["hips", "leftUpperArm", "leftLowerArm"],
    "slots",
  );
  assert.equal(bones.get("hips") === hips, true, "hips is the first node");
  assert.equal(bones.get("leftUpperArm") === upper, true, "direct");
  assert.equal(bones.get("leftLowerArm") === fore, true, "alias");

  const pelvis: THREE.Group = new THREE.Group();
  const node: THREE.Object3D = named("Pelvis");
  pelvis.add(node);
  assert.equal(
    AutoMovieRenderImportedModel.mapHumanoidBones({
      object: pelvis,
      slots: ["hips"],
    }).get("hips") === node,
    true,
    "pelvis alias",
  );
});
