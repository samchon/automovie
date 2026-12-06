import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { DETAIL_NORMAL_TARGET } from "./DETAIL_NORMAL_TARGET";
import { materialOverlayFragment } from "./materialOverlayFragment";

const fragment: string = THREE.ShaderLib.physical.fragmentShader;

describe("materialOverlayFragment", (): void => {
  test("tints a multiply overlay over the base colour and replaces it for a replace overlay, by alpha times strength", (): void => {
    const shader: string = materialOverlayFragment(fragment, [
      { blend: "multiply", roughness: false, normal: false },
      { blend: "replace", roughness: false, normal: false },
    ]);
    assert.ok(shader.includes("float overlayCover0 = overlayColor0.a * overlayStrength0;"));
    assert.ok(shader.includes("diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * overlayColor0.rgb, overlayCover0 );"));
    assert.ok(shader.includes("diffuseColor.rgb = mix( diffuseColor.rgb, overlayColor1.rgb, overlayCover1 );"));
    // Without a roughness or normal overlay those chunks stay untouched.
    assert.ok(shader.includes("#include <roughnessmap_fragment>\n"));
    assert.ok(shader.includes("#include <normal_fragment_maps>"));
  });

  test("mixes roughness by the same coverage and bends the tangent normal before the frame", (): void => {
    const shader: string = materialOverlayFragment(fragment, [
      { blend: "multiply", roughness: true, normal: true },
      { blend: "replace", roughness: false, normal: true },
    ]);
    assert.ok(shader.includes("#include <roughnessmap_fragment>\n\troughnessFactor = mix( roughnessFactor, overlayRoughness0, overlayCover0 );"));
    assert.equal(shader.includes("overlayRoughness1"), false);
    // A tint whiteout-blends its strength-scaled slopes; a replacement mixes its own normal in by coverage.
    assert.ok(shader.includes("overlayN0.xy *= overlayNormalScale0 * overlayStrength0;"));
    assert.ok(shader.includes("mapN = normalize( vec3( mapN.xy + overlayN0.xy, mapN.z * overlayN0.z ) );"));
    assert.ok(shader.includes(`mapN = normalize( mix( mapN, normalize( overlayN1 ), overlayCover1 ) );\n\t${DETAIL_NORMAL_TARGET}`));
  });
});
