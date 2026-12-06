import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { selectFormationShadowPalette } from "./selectFormationShadowPalette";

describe("selectFormationShadowPalette", (): void => {
  const palette: readonly THREE.Material[] = [
    new THREE.MeshBasicMaterial(),
    new THREE.MeshBasicMaterial(),
  ];
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  geometry.addGroup(0, 3, 1);
  geometry.addGroup(3, 3, 0);

  test("selects the material index of the drawn geometry group", (): void => {
    const [first, second] = geometry.groups;
    assert.equal(selectFormationShadowPalette(geometry, palette, first!), palette[1]);
    assert.equal(selectFormationShadowPalette(geometry, palette, second!), palette[0]);
  });

  test("falls back to the first material for a draw that names none of the geometry's groups", (): void => {
    // An equal copy is not the drawn entry: three passes the entry itself.
    const copy: THREE.GeometryGroup = { ...geometry.groups[0]! };
    for (const group of [null, new THREE.Group(), copy])
      assert.equal(selectFormationShadowPalette(geometry, palette, group), palette[0]);
  });

  test("refuses a drawn group whose material the palette lacks", (): void => {
    assert.throws(
      (): unknown =>
        selectFormationShadowPalette(geometry, [palette[0]!], geometry.groups[0]!),
      /needs its palette material/u,
    );
  });
});
