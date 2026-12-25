import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieLight } from "@automovie/interface";
import * as THREE from "three";

import { LIGHT_KINDS } from "../light-kinds/LIGHT_KINDS";
import { buildMediumShader } from "./buildMediumShader";
import type { IFilmMediumPass } from "./IFilmMediumPass";
import type { IMediumLight } from "./IMediumLight";
import { prepareFilmMediumProgram } from "./prepareFilmMediumProgram";

function light(type: IAutoMovieLight["type"]): IMediumLight {
  return { kind: LIGHT_KINDS[type], values: {}, shadow: null };
}

describe("prepareFilmMediumProgram", (): void => {
  test("compiles a depth-free GLSL3 program for a new light signature with this draw's record", (): void => {
    const pass: Pick<IFilmMediumPass, "programs"> = { programs: new Map() };
    const lights: IMediumLight[] = [light("point")];
    const uniforms: Record<string, THREE.IUniform> = { uShift: { value: 0.25 } };
    const program: THREE.RawShaderMaterial = prepareFilmMediumProgram(pass, lights, 1, uniforms);
    assert.equal(program.uniforms, uniforms);
    assert.equal(program.glslVersion, THREE.GLSL3);
    assert.equal(program.fragmentShader, buildMediumShader(lights, 1));
    assert.equal(program.depthTest, false);
    assert.equal(program.depthWrite, false);
    assert.deepEqual([...pass.programs.entries()], [["1|point:none", program]]);
  });

  test("reuses the signature's program, writing this draw's values into the record it was compiled with", (): void => {
    const pass: Pick<IFilmMediumPass, "programs"> = { programs: new Map() };
    const record: Record<string, THREE.IUniform> = { uShift: { value: 0.25 }, uMatte: { value: 0 } };
    const first: THREE.RawShaderMaterial = prepareFilmMediumProgram(pass, [light("spot")], 1, record);
    const again: THREE.RawShaderMaterial = prepareFilmMediumProgram(pass, [light("spot")], 1, {
      uShift: { value: 0.5 },
      uMatte: { value: 1 },
    });
    assert.equal(again, first);
    assert.equal(again.uniforms, record);
    assert.deepEqual(record, { uShift: { value: 0.5 }, uMatte: { value: 1 } });
    assert.notEqual(prepareFilmMediumProgram(pass, [light("spot"), light("spot")], 1, {}), first);
    assert.notEqual(prepareFilmMediumProgram(pass, [light("spot")], 2, {}), first);
    assert.equal(pass.programs.size, 3);
  });
});
