import * as THREE from "three";

import { assert, test } from "../../../../../test/src/support/unit";
import { selectFormationShadowPalette } from "./selectFormationShadowPalette";

test("selects a shadow palette material by geometry group", (): void => {
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  geometry.addGroup(0, 3, 0);
  geometry.addGroup(3, 3, 1);
  geometry.addGroup(6, 3, 1);
  const palette: THREE.Material[] = [
    new THREE.MeshBasicMaterial(),
    new THREE.MeshBasicMaterial(),
  ];
  const [first, second, third] = geometry.groups;
  assert.equal(
    selectFormationShadowPalette(geometry, palette, first!) === palette[0] &&
      selectFormationShadowPalette(geometry, palette, second!) === palette[1] &&
      selectFormationShadowPalette(geometry, palette, third!) === palette[1],
    true,
    "drawn groups",
  );
  assert.equal(
    selectFormationShadowPalette(geometry, palette, null) === palette[0] &&
      selectFormationShadowPalette(geometry, palette, new THREE.Group()) ===
        palette[0],
    true,
    "no drawn group",
  );
  assert.throws(
    (): unknown =>
    selectFormationShadowPalette(geometry, [palette[0]!], second!),
    (): boolean => true,
    "a missing palette index",
  );
  geometry.dispose();
  for (const material of palette) material.dispose();
});
