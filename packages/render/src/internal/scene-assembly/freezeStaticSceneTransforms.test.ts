import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { withFrozenSceneMatrices } from "../film-compositing/withFrozenSceneMatrices";
import { applySampledObjectMotion } from "../skeletal-pose/applySampledObjectMotion";
import { applySceneObjectTransform } from "../skeletal-pose/applySceneObjectTransform";
import { freezeStaticSceneTransforms } from "./freezeStaticSceneTransforms";
import { transformMightBeTimeVarying } from "./transformMightBeTimeVarying";

describe("freezeStaticSceneTransforms & withFrozenSceneMatrices (OpenUSD/Bevy matrix freeze)", (): void => {
  test("classifies static vs time-varying subtrees and eliminates static updateMatrix calls across forward, reverse, and shuffled seeks", (): void => {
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
    dynamicGroup.userData.automovieTransformTimeVarying = true;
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

    assert.equal(transformMightBeTimeVarying(staticGroup), false);
    assert.equal(transformMightBeTimeVarying(staticMesh), false);
    assert.equal(transformMightBeTimeVarying(dynamicGroup), true);
    assert.equal(transformMightBeTimeVarying(bone), true);
    assert.equal(transformMightBeTimeVarying(childProp), true);

    const summary = freezeStaticSceneTransforms(scene);
    assert.equal(summary.frozenCount, 2);
    assert.equal(summary.dynamicCount, 3);
    assert.equal(staticGroup.matrixAutoUpdate, false);
    assert.equal(staticMesh.matrixAutoUpdate, false);
    assert.equal(dynamicGroup.matrixAutoUpdate, true);
    assert.equal(bone.matrixAutoUpdate, true);
    assert.equal(childProp.matrixAutoUpdate, true);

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
  });

  test("withFrozenSceneMatrices updates once across nested multi-pass renders and restores on throw", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const node: THREE.Group = new THREE.Group();
    node.position.set(1, 2, 3);
    scene.add(node);

    let updateCalls: number = 0;
    const orig = scene.updateMatrixWorld.bind(scene);
    scene.updateMatrixWorld = (force?: boolean): void => {
      ++updateCalls;
      orig(force);
    };

    const observedFlags: boolean[] = [];
    withFrozenSceneMatrices(scene, (): void => {
      observedFlags.push(scene.matrixWorldAutoUpdate);
      // Nested multi-pass call must not trigger a second scene.updateMatrixWorld().
      withFrozenSceneMatrices(scene, (): void => {
        observedFlags.push(scene.matrixWorldAutoUpdate);
      });
    });

    assert.equal(updateCalls, 1);
    assert.deepEqual(observedFlags, [false, false]);
    assert.equal(scene.matrixWorldAutoUpdate, true);
    assert.deepEqual(node.matrixWorld.elements.slice(12, 15), [1, 2, 3]);

    // Restores matrixWorldAutoUpdate even when a pass throws.
    assert.throws((): void => {
      withFrozenSceneMatrices(scene, (): void => {
        assert.equal(scene.matrixWorldAutoUpdate, false);
        throw new Error("pass failure");
      });
    }, /pass failure/);
    assert.equal(scene.matrixWorldAutoUpdate, true);
  });
});
