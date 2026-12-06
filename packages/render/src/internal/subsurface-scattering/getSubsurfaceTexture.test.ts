import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { getSubsurfaceTexture } from "./getSubsurfaceTexture";
import { subsurfaceTable } from "./subsurfaceTable";

describe("getSubsurfaceTexture", (): void => {
  test("hands every caller the one texture prepared when the module loaded", (): void => {
    assert.equal(getSubsurfaceTexture(), getSubsurfaceTexture());
  });

  test("stores the table as a 64 by 32 red half-float image, row j at offset 64 j, sampled linearly and clamped", (): void => {
    const texture: THREE.DataTexture = getSubsurfaceTexture();
    assert.deepEqual([texture.image.width, texture.image.height], [64, 32]);
    assert.deepEqual([texture.format, texture.type], [THREE.RedFormat, THREE.HalfFloatType]);
    assert.deepEqual([texture.minFilter, texture.magFilter], [THREE.LinearFilter, THREE.LinearFilter]);
    assert.deepEqual([texture.wrapS, texture.wrapT], [THREE.ClampToEdgeWrapping, THREE.ClampToEdgeWrapping]);
    const data: THREE.TypedArray | null = texture.image.data;
    assert.ok(data instanceof Uint16Array);
    const table: number[][] = subsurfaceTable();
    const cells: [j: number, i: number][] = [[0, 0], [0, 63], [7, 20], [31, 0], [31, 63]];
    for (const [j, i] of cells) {
      const stored: number = THREE.DataUtils.fromHalfFloat(data[j * 64 + i] ?? NaN);
      const exact: number = table[j]?.[i] ?? NaN;
      // A half float keeps 11 significant bits.
      assert.ok(Math.abs(stored - exact) <= 2 ** -11 * Math.max(exact, 2 ** -14), `${j},${i}`);
    }
  });
});
