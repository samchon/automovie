import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { colorForSemanticMaskIndex } from "./colorForSemanticMaskIndex";

describe("colorForSemanticMaskIndex", (): void => {
  /** Float error of the HSL round trip. */
  const HSL_TOLERANCE: number = 1e-6;

  function hsl(index: number): THREE.HSL {
    const out: THREE.HSL = { h: 0, s: 0, l: 0 };
    colorForSemanticMaskIndex(index).getHSL(
      out,
      THREE.LinearSRGBColorSpace,
    );
    return out;
  }

  test("steps the hue by the golden angle at full saturation and mid lightness", (): void => {
    assert.deepEqual(colorForSemanticMaskIndex(0).toArray(), [1, 0, 0]);
    // Index 3 wraps past one turn: 412.524 degrees is 52.524.
    for (const [index, degrees] of [[1, 137.508], [3, 52.524]] as const) {
      const color: THREE.HSL = hsl(index);
      assert.ok(Math.abs(color.h - degrees / 360) < HSL_TOLERANCE, `hue ${index}`);
      assert.ok(Math.abs(color.s - 1) < HSL_TOLERANCE, `saturation ${index}`);
      assert.ok(Math.abs(color.l - 0.5) < HSL_TOLERANCE, `lightness ${index}`);
    }
  });

  test("gives a dozen neighbouring indices distinct colours, the same on every call", (): void => {
    const hex = (index: number): string =>
      colorForSemanticMaskIndex(index).getHexString();
    const first: string[] = Array.from({ length: 12 }, (_: unknown, i: number): string => hex(i));
    assert.equal(new Set(first).size, 12);
    assert.deepEqual(Array.from({ length: 12 }, (_: unknown, i: number): string => hex(i)), first);
  });
});
