import * as THREE from "three";

import { assert, test } from "../../../../test/src/support/unit";
import { AutoMovieRenderSemanticMask } from "../index";

test("maps mask channels to their packed color components", (): void => {
  /** Tolerance of the hue read back from a colour. */
  const HUE_TOLERANCE: number = 1e-6;

  assert.deepEqual(
    AutoMovieRenderSemanticMask.colorForIndex(0).toArray(),
    [1, 0, 0],
    "red",
  );
  const hsl: THREE.HSL = { h: 0, s: 0, l: 0 };
  AutoMovieRenderSemanticMask.colorForIndex(1).getHSL(
    hsl,
    THREE.LinearSRGBColorSpace,
  );
  assert.equal(
    Math.abs(hsl.h - 137.508 / 360) < HUE_TOLERANCE &&
      Math.abs(hsl.s - 1) < HUE_TOLERANCE &&
      Math.abs(hsl.l - 0.5) < HUE_TOLERANCE,
    true,
    "step",
  );
  assert.deepEqual(
    new Set(
      Array.from({ length: 12 }, (_: unknown, index: number): string =>
        AutoMovieRenderSemanticMask.colorForIndex(index).getHexString(),
      ),
    ).size,
    12,
    "distinct",
  );
});
