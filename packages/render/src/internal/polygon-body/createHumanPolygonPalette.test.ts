import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createHumanPolygonPalette } from "./createHumanPolygonPalette";

function parts(): Map<string, THREE.Mesh> {
  return new Map(["head", "chest", "hips"].map((name: string): [string, THREE.Mesh] => [name, new THREE.Mesh()]));
}

describe("createHumanPolygonPalette", (): void => {
  test("tints coloured parts with one clone per colour and leaves the rest on the base material", (): void => {
    const base: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({ roughness: 0.85 });
    const meshes: Map<string, THREE.Mesh> = parts();
    createHumanPolygonPalette(base, meshes).setPartColors({ head: 0xff0000, chest: 0xff0000 });
    const [head, chest, hips] = ["head", "chest", "hips"].map((name: string): THREE.Material | THREE.Material[] | undefined => meshes.get(name)?.material);
    assert.equal(head, chest);
    assert.ok(head instanceof THREE.MeshStandardMaterial && head !== base);
    assert.deepEqual([head.color.getHex(), head.roughness], [0xff0000, 0.85]);
    assert.equal(hips, base);
  });

  test("retires the previous tints when recoloured and on dispose, never the base", (): void => {
    const base: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
    let baseRetired: boolean = false;
    base.addEventListener("dispose", (): void => {
      baseRetired = true;
    });
    const meshes: Map<string, THREE.Mesh> = parts();
    const palette: ReturnType<typeof createHumanPolygonPalette> = createHumanPolygonPalette(base, meshes);
    palette.setPartColors({ head: 0x00ff00 });
    const first: THREE.Material | THREE.Material[] | undefined = meshes.get("head")?.material;
    assert.ok(first instanceof THREE.Material);
    let retired: number = 0;
    first.addEventListener("dispose", (): void => {
      ++retired;
    });
    palette.setPartColors();
    assert.deepEqual([meshes.get("head")?.material, retired], [base, 1]);
    palette.setPartColors({ head: 0x0000ff });
    palette.dispose();
    assert.equal(baseRetired, false);
    assert.equal(palette.failure, undefined);
  });

  test("refuses a colour outside RGB before changing any part", (): void => {
    const base: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
    const meshes: Map<string, THREE.Mesh> = parts();
    meshes.forEach((mesh: THREE.Mesh): void => {
      mesh.material = base;
    });
    assert.throws((): void => createHumanPolygonPalette(base, meshes).setPartColors({ head: -1 }), /RGB hex integers/u);
    assert.equal(meshes.get("head")?.material, base);
  });
});
