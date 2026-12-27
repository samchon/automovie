import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { materialOverlayFragment } from "./materialOverlayFragment";

const fragment: string = THREE.ShaderLib.physical.fragmentShader;

describe("materialOverlayFragment", (): void => {
  test("lays the colours over each other in their order and leaves roughness and normal alone where no overlay has them", (): void => {
    const shader: string = materialOverlayFragment(fragment, [
      { blend: "multiply", roughness: false, normal: false },
      { blend: "replace", roughness: false, normal: false },
    ]);
    assert.ok(shader.lastIndexOf("overlayCover0") < shader.lastIndexOf("overlayCover1"));
    assert.ok(shader.includes("#include <roughnessmap_fragment>\n"));
    assert.ok(shader.includes("#include <normal_fragment_maps>"));
    assert.doesNotMatch(shader, /overlayRoughness|overlayN\d/u);
    const [tint, cover] = (["multiply", "replace"] as const).map((blend): string =>
      materialOverlayFragment(fragment, [{ blend, roughness: false, normal: false }]));
    assert.notEqual(tint, cover);
  });

  test("reads the roughness and the normal of the overlays that have them", (): void => {
    const shader: string = materialOverlayFragment(fragment, [
      { blend: "multiply", roughness: true, normal: true },
      { blend: "replace", roughness: false, normal: true },
    ]);
    assert.deepEqual(new Set(shader.match(/overlay(?:Roughness|N)\d/gu)), new Set(["overlayRoughness0", "overlayN0", "overlayN1"]));
  });
});
