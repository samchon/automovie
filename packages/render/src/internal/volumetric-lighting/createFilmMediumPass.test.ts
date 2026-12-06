import * as THREE from "three";

import { AutoMovieRenderFilmResponseShaders } from "../../scene/AutoMovieRenderFilmResponseShaders";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createFilmMediumPass } from "./createFilmMediumPass";
import type { IFilmMediumPass } from "./IFilmMediumPass";

describe("createFilmMediumPass", (): void => {
  test("puts an unculled full-frame quad drawing the copy program alone in its scene", (): void => {
    const pass: IFilmMediumPass = createFilmMediumPass();
    assert.deepEqual(pass.frame.children, [pass.quad]);
    assert.equal(pass.quad.material, pass.copy);
    assert.equal(pass.quad.frustumCulled, false);
    assert.deepEqual(
      [pass.quad.geometry.parameters.width, pass.quad.geometry.parameters.height],
      [2, 2],
    );
    assert.equal(pass.copy.fragmentShader, AutoMovieRenderFilmResponseShaders.downsample);
    assert.equal(pass.copy.uniforms.tSource?.value, null);
    assert.equal(pass.copy.depthTest, false);
    assert.equal(pass.copy.depthWrite, false);
    assert.ok(pass.camera instanceof THREE.OrthographicCamera);
  });

  test("allocates no target and compiles no march program yet, and shares nothing between passes", (): void => {
    const [a, b]: IFilmMediumPass[] = [createFilmMediumPass(), createFilmMediumPass()];
    assert.equal(a.target, null);
    assert.equal(a.programs.size, 0);
    assert.notEqual(a.programs, b.programs);
    assert.notEqual(a.copy, b.copy);
  });
});
