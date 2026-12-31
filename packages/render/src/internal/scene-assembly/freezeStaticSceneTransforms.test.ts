import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { applySampledObjectMotion } from "../skeletal-pose/applySampledObjectMotion";
import { applySceneObjectTransform } from "../skeletal-pose/applySceneObjectTransform";
import { freezeStaticSceneTransforms } from "./freezeStaticSceneTransforms";
import { listUncomposedTransforms } from "../test/render/listUncomposedTransforms";

describe("freezeStaticSceneTransforms (OpenUSD/Bevy matrix freeze)", (): void => {
  test("composes only the stated nodes across forward, reverse and shuffled seeks", (): void => {
    const scene: THREE.Scene = new THREE.Scene();

    const staticGroup: THREE.Group = new THREE.Group();
    staticGroup.name = "room";
    staticGroup.position.set(2, 0.5, -1);
    const staticMesh: THREE.Mesh = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshBasicMaterial(),
    );
    staticMesh.name = "wall";
    staticMesh.position.set(0, 1, 0);
    staticGroup.add(staticMesh);
    scene.add(staticGroup);

    const dynamicGroup: THREE.Group = new THREE.Group();
    dynamicGroup.name = "actor";
    const bone: THREE.Bone = new THREE.Bone();
    bone.name = "hips";
    const childProp: THREE.Mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.2, 0.2),
      new THREE.MeshBasicMaterial(),
    );
    childProp.name = "held-cup";
    childProp.position.set(0.3, 0.4, 0.1);
    bone.add(childProp);
    dynamicGroup.add(bone);
    scene.add(dynamicGroup);

    freezeStaticSceneTransforms(scene, [dynamicGroup, bone]);
    assert.equal(staticGroup.matrixAutoUpdate, false);
    assert.equal(staticMesh.matrixAutoUpdate, false);
    assert.equal(dynamicGroup.matrixAutoUpdate, true);
    assert.equal(bone.matrixAutoUpdate, true);
    assert.equal(childProp.matrixAutoUpdate, false);

    // Spy on static node updateMatrix to prove zero recompositions across seeks.
    let staticUpdateCalls: number = 0;
    const originalUpdate = staticMesh.updateMatrix.bind(staticMesh);
    staticMesh.updateMatrix = (): void => {
      ++staticUpdateCalls;
      originalUpdate();
    };

    const baselineStaticWorld: number[] = [...staticMesh.matrixWorld.elements];
    const evaluateAt = (frame: number): number[] => {
      dynamicGroup.position.set(frame * 0.5, 0, -frame * 0.25);
      bone.rotation.set(0, frame * 0.1, 0);
      scene.updateMatrixWorld();
      return [...childProp.matrixWorld.elements];
    };

    const forward: number[][] = [0, 1, 2, 3].map(evaluateAt);
    const reverse: number[][] = [3, 2, 1, 0].map(evaluateAt).reverse();
    const shuffledOrder: number[] = [2, 0, 3, 1];
    const shuffled: number[][] = new Array(4);
    for (const f of shuffledOrder) shuffled[f] = evaluateAt(f);

    assert.equal(staticUpdateCalls, 0);
    assert.deepEqual([...staticMesh.matrixWorld.elements], baselineStaticWorld);
    assert.deepEqual(reverse, forward);
    assert.deepEqual(shuffled, forward);

    // Explicit transform writers still keep frozen nodes bit-exact if animated later.
    applySceneObjectTransform(staticGroup, {
      translation: { x: 4, y: 1, z: -2 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    });
    applySampledObjectMotion(
      [
        {
          channel: { kind: "node", node: "room", path: "translation" },
          value: [5, 2, -3],
        },
      ],
      (id: string): THREE.Object3D | undefined =>
        id === "room" ? staticGroup : undefined,
    );
    scene.updateMatrixWorld(true);
    assert.deepEqual(staticMesh.matrixWorld.elements.slice(12, 15), [5, 3, -3]);
    assert.deepEqual(listUncomposedTransforms(scene), []);

    // A writer that neither states its node nor composes it is found.
    staticMesh.position.x = 7;
    assert.deepEqual(listUncomposedTransforms(scene), ["wall"]);
  });
});
