import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { getOverlayFlatNormal } from "./getOverlayFlatNormal";

describe("getOverlayFlatNormal", (): void => {
  test("lends one shared non-colour texel that decodes to the unbent tangent normal", (): void => {
    const flat: THREE.DataTexture = getOverlayFlatNormal();
    assert.equal(getOverlayFlatNormal(), flat);
    assert.deepEqual([flat.image.width, flat.image.height, flat.colorSpace], [1, 1, THREE.NoColorSpace]);
    assert.deepEqual(Array.from(flat.image.data ?? []), [128, 128, 255, 255]);
    // n = texel / 255 * 2 - 1: the slopes are within one 8-bit step of zero and z is exactly one.
    const decoded: number[] = [128, 128, 255].map((value: number): number => (value / 255) * 2 - 1);
    assert.ok(Math.abs(decoded[0]) <= 1 / 255 && Math.abs(decoded[1]) <= 1 / 255);
    assert.equal(decoded[2], 1);
  });
});
