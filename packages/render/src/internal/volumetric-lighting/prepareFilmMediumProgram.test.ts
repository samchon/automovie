import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { buildMediumShader } from "./buildMediumShader";
import type { IFilmMediumPass } from "./IFilmMediumPass";
import type { IMediumLight } from "./IMediumLight";
import { prepareFilmMediumProgram } from "./prepareFilmMediumProgram";

function light(kind: IMediumLight["kind"]): IMediumLight {
  return {
    kind,
    color: new THREE.Vector3(),
    position: new THREE.Vector3(),
    direction: new THREE.Vector3(0, 0, -1),
    range: 0,
    cone: -1,
    across: new THREE.Vector3(),
    up: new THREE.Vector3(),
    shadow: null,
  };
}

describe("prepareFilmMediumProgram", (): void => {
  test("compiles a depth-free GLSL3 program for a new light signature with this draw's record", (): void => {
    const pass: Pick<IFilmMediumPass, "programs"> = { programs: new Map() };
    const lights: IMediumLight[] = [light("point")];
    const uniforms: Record<string, THREE.IUniform> = { uShift: { value: 0.25 } };
    const program: THREE.RawShaderMaterial = prepareFilmMediumProgram(pass, lights, uniforms);
    assert.equal(program.uniforms, uniforms);
    assert.equal(program.glslVersion, THREE.GLSL3);
    assert.equal(program.fragmentShader, buildMediumShader(lights));
    assert.equal(program.depthTest, false);
    assert.equal(program.depthWrite, false);
    assert.deepEqual([...pass.programs.entries()], [["point:none", program]]);
  });

  test("reuses the signature's program, writing this draw's values into the record it was compiled with", (): void => {
    const pass: Pick<IFilmMediumPass, "programs"> = { programs: new Map() };
    const record: Record<string, THREE.IUniform> = { uShift: { value: 0.25 }, uMatte: { value: 0 } };
    const first: THREE.RawShaderMaterial = prepareFilmMediumProgram(pass, [light("spot")], record);
    const again: THREE.RawShaderMaterial = prepareFilmMediumProgram(pass, [light("spot")], {
      uShift: { value: 0.5 },
      uMatte: { value: 1 },
    });
    assert.equal(again, first);
    assert.equal(again.uniforms, record);
    assert.deepEqual(record, { uShift: { value: 0.5 }, uMatte: { value: 1 } });
    assert.notEqual(prepareFilmMediumProgram(pass, [light("spot"), light("spot")], {}), first);
    assert.equal(pass.programs.size, 2);
  });
});
