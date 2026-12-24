import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { SHADER_LINES } from "../shader-program/SHADER_LINES";
import { reliefWeightFragment } from "./reliefWeightFragment";

describe("reliefWeightFragment", (): void => {
  test("multiplies the base slopes by the relief weight right after their native scale", (): void => {
    const shader: string = reliefWeightFragment(THREE.ShaderLib.physical.fragmentShader);
    assert.ok(shader.includes("#include <common>\nvarying float vReliefWeight;"));
    assert.ok(shader.includes(`${SHADER_LINES.normalSlopes.text}\nmapN.xy *= vReliefWeight;`));
    assert.equal(shader.includes("#include <normal_fragment_maps>"), false);
  });

  test("runs before a detail splice on an already expanded chunk", (): void => {
    const expanded: string = THREE.ShaderLib.physical.fragmentShader.replace(
      "#include <normal_fragment_maps>",
      THREE.ShaderChunk.normal_fragment_maps,
    );
    assert.equal(reliefWeightFragment(expanded).split("mapN.xy *= vReliefWeight;").length, 2);
  });

  test("refuses a shader whose normal map has no scale line", (): void => {
    assert.throws((): string => reliefWeightFragment("#include <common>\nvoid main() {}"),/0 times.*normalSlopes/u);
  });
});
