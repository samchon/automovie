import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { DETAIL_NORMAL_TARGET } from "./DETAIL_NORMAL_TARGET";
import { detailNormalFragment } from "./detailNormalFragment";

describe("detailNormalFragment", (): void => {
  test("declares the detail inputs and whiteout-blends the scaled detail slopes before the tangent frame", (): void => {
    const shader: string = detailNormalFragment(THREE.ShaderLib.physical.fragmentShader);
    assert.ok(
      shader.includes(
        "#include <common>\nuniform sampler2D detailNormalMap;\nuniform float detailNormalScale;\nvarying vec2 vDetailNormalUv;",
      ),
    );
    assert.ok(
      shader.includes(
        `detailN.xy *= detailNormalScale;\n\tmapN = normalize( vec3( mapN.xy + detailN.xy, mapN.z * detailN.z ) );\n\t${DETAIL_NORMAL_TARGET}`,
      ),
    );
  });

  test("refuses a shader with no tangent-space normal map", (): void => {
    assert.throws((): string => detailNormalFragment("#include <common>\nvoid main() {}"), /tangent-space line/u);
  });
});
