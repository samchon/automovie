import * as THREE from "three";

import { compileMaterialShaderSource } from "../../../../../tooling/test-runner/src/support/render/compileMaterialShaderSource";
import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/IAutoMovieRenderMaterialShaderSource";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createFlameMaterial } from "./createFlameMaterial";

describe("createFlameMaterial", (): void => {
  test("glows additively at the chromaticity times the luminance, over what lies behind it", (): void => {
    const material: THREE.MeshBasicMaterial = createFlameMaterial({ r: 1, g: 0.5, b: 0.25 }, 400);
    assert.deepEqual(material.color.toArray(), [400, 200, 100]);
    assert.deepEqual(
      [material.blending, material.transparent, material.depthWrite, material.side],
      [THREE.AdditiveBlending, true, false, THREE.DoubleSide],
    );
  });

  test("fades the outgoing light by |n · v|^1.5 just before the opaque output", (): void => {
    const shader: IAutoMovieRenderMaterialShaderSource = compileMaterialShaderSource(
      createFlameMaterial({ r: 1, g: 1, b: 1 }, 1),
      THREE.ShaderLib.basic,
    );
    assert.ok(shader.vertexShader.includes("#include <project_vertex>\nvFlameNormal = normalize( normalMatrix * normal );\nvFlameView = -mvPosition.xyz;"));
    assert.ok(
      shader.fragmentShader.includes(
        "outgoingLight *= pow( abs( dot( normalize( vFlameNormal ), normalize( vFlameView ) ) ), 1.5 );\n#include <opaque_fragment>",
      ),
    );
    for (const stage of [shader.vertexShader, shader.fragmentShader])
      assert.ok(stage.includes("#include <common>\nvarying vec3 vFlameNormal;\nvarying vec3 vFlameView;"));
  });
});
