import * as THREE from "three";

import { assert, test } from "../../../../test/src/support/unit";
import { AutoMovieRenderInspectionMaterial } from "../index";

test("colors inspection objects by their operation and restores their materials", (): void => {
  const original: THREE.Material = new THREE.MeshStandardMaterial();
  const other: THREE.Material = new THREE.MeshStandardMaterial();
  const hero: THREE.Mesh<THREE.BufferGeometry, THREE.Material> = new THREE.Mesh(
    new THREE.BoxGeometry(),
    original,
  );
  const lamp: THREE.Mesh<THREE.BufferGeometry, THREE.Material> = new THREE.Mesh(
    new THREE.BoxGeometry(),
    other,
  );
  const meshes = [
    { path: "hero", mesh: hero },
    { path: "lamp", mesh: lamp },
  ];
  const restore: () => void = AutoMovieRenderInspectionMaterial.colorObjects({
    meshes,
    shade: "beauty",
    color: [
      { pattern: "hero", color: 0x112233 },
      { pattern: "hero", color: 0xff8800 },
    ],
  });
  const painted: THREE.Material = hero.material;
  assert.equal(lamp.material === other, true, "lamp untouched");
  assert.equal(
    painted !== original &&
      painted.side === THREE.DoubleSide &&
      painted.isMeshBasicMaterial === true,
    true,
    "hero painted",
  );
  let disposed: number = 0;
  painted.addEventListener("dispose", (): void => {
    ++disposed;
  });
  restore();
  assert.equal(hero.material === original, true, "restored");
  assert.deepEqual(disposed, 1, "disposed");

  const clay: () => void = AutoMovieRenderInspectionMaterial.colorObjects({
    meshes,
    shade: "clay",
    color: [{ pattern: "lamp", color: 0x00ff00 }],
  });
  assert.deepEqual(lamp.material.isMeshLambertMaterial, true, "lit");
  clay();
  assert.throws(
    (): void => {
    AutoMovieRenderInspectionMaterial.colorObjects({
      meshes,
      shade: "depth",
      color: [{ pattern: "hero", color: 0xff0000 }],
    });
  },
    (): boolean => true,
    "other shade",
  );
  assert.equal(hero.material === original, true, "nothing left swapped");
});
