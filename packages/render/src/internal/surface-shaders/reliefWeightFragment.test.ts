import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { reliefWeightFragment } from "./reliefWeightFragment";

describe("reliefWeightFragment", (): void => {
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
