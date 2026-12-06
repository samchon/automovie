import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createFilmMediumPass } from "./createFilmMediumPass";
import { disposeFilmMediumPass } from "./disposeFilmMediumPass";
import type { IFilmMediumPass } from "./IFilmMediumPass";
import { prepareFilmMediumTarget } from "./prepareFilmMediumTarget";

function watch(resource: THREE.EventDispatcher<{ dispose: object }>, log: string[], name: string): void {
  resource.addEventListener("dispose", (): void => {
    log.push(name);
  });
}

describe("disposeFilmMediumPass", (): void => {
  test("disposes the target, every program, the copy program and the quad geometry, and forgets them", (): void => {
    const pass: IFilmMediumPass = createFilmMediumPass();
    const log: string[] = [];
    watch(prepareFilmMediumTarget(pass, 2, 2), log, "target");
    for (const signature of ["a", "b"]) {
      const program: THREE.RawShaderMaterial = new THREE.RawShaderMaterial();
      watch(program, log, signature);
      pass.programs.set(signature, program);
    }
    watch(pass.copy, log, "copy");
    watch(pass.quad.geometry, log, "geometry");
    disposeFilmMediumPass(pass);
    assert.deepEqual(log, ["target", "a", "b", "copy", "geometry"]);
    assert.equal(pass.target, null);
    assert.equal(pass.programs.size, 0);
  });

  test("disposes a pass that never marched", (): void => {
    const pass: IFilmMediumPass = createFilmMediumPass();
    disposeFilmMediumPass(pass);
    assert.equal(pass.target, null);
  });
});
