import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { colorInspectionObjects } from "./colorInspectionObjects";

describe("colorInspectionObjects", (): void => {
  function mesh(): THREE.Mesh {
    return new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
  }

  test("paints beauty matches unlit in the last matching colour and leaves others", (): void => {
    const hero: THREE.Mesh = mesh();
    const lamp: THREE.Mesh = mesh();
    const lampMaterial = lamp.material;
    colorInspectionObjects({
      meshes: [
        { path: "hero", mesh: hero },
        { path: "lamp", mesh: lamp },
      ],
      shade: "beauty",
      color: [
        { pattern: "hero", color: 0x112233 },
        { pattern: "hero", color: 0xff8800 },
      ],
    });
    assert.ok(hero.material instanceof THREE.MeshBasicMaterial);
    assert.equal(hero.material.color.getHex(), 0xff8800);
    assert.equal(hero.material.side, THREE.DoubleSide);
    assert.equal(hero.material.fog, false);
    assert.equal(hero.material.toneMapped, false);
    assert.equal(lamp.material, lampMaterial);
  });

  test("paints clay matches lit, selecting an object by its identity path too", (): void => {
    const lamp: THREE.Mesh = mesh();
    colorInspectionObjects({
      meshes: [{ path: "Desk Lamp", identity: "lamp", mesh: lamp }],
      shade: "clay",
      color: [{ pattern: "lamp", color: 0x00ff00 }],
    });
    assert.ok(lamp.material instanceof THREE.MeshLambertMaterial);
    assert.equal(lamp.material.color.getHex(), 0x00ff00);
  });

  test("restores each mesh's own material and disposes the painted ones", (): void => {
    const meshes: THREE.Mesh[] = [mesh(), mesh()];
    const own = meshes.map((each: THREE.Mesh) => each.material);
    const restore: () => void = colorInspectionObjects({
      meshes: meshes.map((each: THREE.Mesh, i: number) => ({ path: `m${i}`, mesh: each })),
      shade: "beauty",
      color: [{ pattern: "m*", color: 0xffffff }],
    });
    let disposed: number = 0;
    for (const { material } of meshes) {
      assert.ok(material instanceof THREE.Material);
      material.addEventListener("dispose", (): void => {
        ++disposed;
      });
    }
    restore();
    assert.deepEqual(meshes.map((each: THREE.Mesh) => each.material), own);
    assert.equal(disposed, 2);
  });

  test("keeps a shade that encodes a quantity and names the colour it does not take", (): void => {
    const hero: THREE.Mesh = mesh();
    const own = hero.material;
    const meshes = [{ path: "hero", mesh: hero }];
    const restore: () => void = colorInspectionObjects({ meshes, shade: "depth", color: [{ pattern: "hero", color: 0xff0000 }] });
    assert.equal(hero.material, own);
    assert.deepEqual(readDrawFaults(hero).map(({ message }) => message),
      ['Inspection colour for "hero" applies under beauty, clay, not depth']);
    restore();
    assert.deepEqual(readDrawFaults(hero), []);
    // With no match there is nothing to hide, so the shade is accepted.
    colorInspectionObjects({ meshes, shade: "depth", color: [{ pattern: "lamp", color: 0xff0000 }] })();
    assert.equal(hero.material, own);
  });
});
