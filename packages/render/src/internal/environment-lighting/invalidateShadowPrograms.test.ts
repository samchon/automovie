import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { invalidateShadowPrograms } from "./invalidateShadowPrograms";

describe("invalidateShadowPrograms", (): void => {
  test("marks every material of every drawable once, including the scene's override", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const shared: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
    const second: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const line: THREE.LineBasicMaterial = new THREE.LineBasicMaterial();
    const points: THREE.PointsMaterial = new THREE.PointsMaterial();
    const sprite: THREE.SpriteMaterial = new THREE.SpriteMaterial();
    const override: THREE.MeshDepthMaterial = new THREE.MeshDepthMaterial();
    scene.overrideMaterial = override;
    const group: THREE.Group = new THREE.Group();
    group.add(new THREE.Mesh(new THREE.BoxGeometry(), [shared, second]), new THREE.Mesh(new THREE.BoxGeometry(), shared));
    scene.add(group, new THREE.Line(new THREE.BufferGeometry(), line), new THREE.Points(new THREE.BufferGeometry(), points), new THREE.Sprite(sprite));
    const materials: THREE.Material[] = [shared, second, line, points, sprite, override];
    const before: number[] = materials.map((material: THREE.Material): number => material.version);
    invalidateShadowPrograms(scene);
    // Each distinct material is marked exactly once, however many drawables share it.
    assert.deepEqual(
      materials.map((material: THREE.Material, i: number): number => material.version - before[i]),
      [1, 1, 1, 1, 1, 1],
    );
  });

  test("leaves a material no drawable in the scene uses", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const unused: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    scene.add(new THREE.Group(), new THREE.PointLight());
    invalidateShadowPrograms(scene);
    assert.equal(unused.version, 0);
  });
});
