import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { FILM_RESPONSE_SHADERS } from "./FILM_RESPONSE_SHADERS";

describe("FILM_RESPONSE_SHADERS", (): void => {
  test("dispatches the final pass's curve branches to three.js's own tone curves", (): void => {
    const shader: string = FILM_RESPONSE_SHADERS.final;
    assert.ok(shader.includes(THREE.ShaderChunk.tonemapping_pars_fragment));
    assert.match(shader, /if \(uCurve == 1\) c = ACESFilmicToneMapping\(c\);/u);
    assert.match(shader, /if \(uCurve == 2\) c = AgXToneMapping\(c\);/u);
    assert.match(shader, /if \(uCurve == 3\) c = NeutralToneMapping\(c\);/u);
  });

  test("declares every uniform the stage writes in the programs that read it", (): void => {
    assert.match(FILM_RESPONSE_SHADERS.blur, /uniform float uWeights\[32\];/u);
    assert.match(FILM_RESPONSE_SHADERS.blur, /uniform int uRadius;/u);
    assert.match(FILM_RESPONSE_SHADERS.accumulate, /uniform int uFirst;/u);
    assert.match(FILM_RESPONSE_SHADERS.accumulate, /uniform float uScale;/u);
    for (const name of ["uCurve", "uGrade", "uAlpha", "uGlareStrength"])
      assert.match(
        FILM_RESPONSE_SHADERS.final,
        new RegExp(`uniform (?:int|float) ${name};`, "u"),
        name,
      );
  });
});
