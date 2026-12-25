import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { addRenderShaderPatch } from "../material-textures/addRenderShaderPatch";
import { compileMaterialShaderSource } from "../test/render/compileMaterialShaderSource";
import type { IFilmHaze } from "./IFilmHaze";
import { createHazePatch } from "./createHazePatch";

const cells: IFilmHaze.ICells = {
  automovieHazeOn: { value: 0 },
  automovieHazeLight: { value: null },
  automovieHazeSize: { value: new THREE.Vector2() },
};

function compile(added: boolean, base?: { vertexShader: string; fragmentShader: string }): string {
  const material: THREE.Material = new THREE.MeshPhysicalMaterial();
  addRenderShaderPatch(material, createHazePatch(3, added, cells));
  return compileMaterialShaderSource(material, base).fragmentShader;
}

test("a surface keeps its light by its own way and takes the haze before it, before the picture is toned", (): void => {
  const program: string = compile(false);
  const lit: number = program.indexOf("gl_FragColor.rgb = gl_FragColor.rgb * hazePass + hazeLight;");
  assert.ok(lit > program.indexOf("#include <opaque_fragment>"));
  assert.ok(lit < program.indexOf("#include <tonemapping_fragment>"));
  assert.match(program, /uniform float automovieHazeExtinction\[3\];/u);
  // What a window shows loses the haze before the window, which is put over it again.
  assert.match(program, /hazeSample\.rgb = max\( hazeSample\.rgb - hazeLight, 0\.0 \)/u);
  assert.doesNotMatch(program, /return textureBicubic\( transmissionSamplerMap, fragCoord\.xy, lod \);/u);
});

test("added light brings no haze of its own", (): void => {
  assert.match(compile(true), /gl_FragColor\.rgb = gl_FragColor\.rgb \* hazePass;/u);
});

test("a program without transmission takes the haze as well", (): void => {
  assert.match(compile(false, THREE.ShaderLib.points), /\* hazePass \+ hazeLight;/u);
});
