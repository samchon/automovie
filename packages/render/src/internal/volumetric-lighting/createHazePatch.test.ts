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

/** Whether the surface's finished colour loses light to the haze, and whether it gains the haze's own. */
function haze(added: boolean, base?: { vertexShader: string; fragmentShader: string }): [loses: boolean, gains: boolean] {
  const material: THREE.Material = new THREE.MeshPhysicalMaterial();
  addRenderShaderPatch(material, createHazePatch(3, added, cells));
  const { fragmentShader, uniforms } = compileMaterialShaderSource(material, base);
  material.dispose();
  assert.equal(uniforms.automovieHazeLight, cells.automovieHazeLight);
  const lit: number = fragmentShader.indexOf("#include <opaque_fragment>");
  const toned: number = fragmentShader.indexOf("#include <tonemapping_fragment>");
  assert.ok(lit > 0 && toned > lit);
  const between: string = fragmentShader.slice(lit, toned);
  assert.equal(/haze/u.test(fragmentShader.slice(toned)), false);
  return [between.includes("hazePass"), between.includes("hazeLight")];
}

test("a surface keeps its light by its own way and takes the haze before it, before the picture is toned", (): void => {
  assert.deepEqual(haze(false), [true, true]);
});

test("added light brings no haze of its own", (): void => {
  assert.deepEqual(haze(true), [true, false]);
});

test("a program without transmission takes the haze as well", (): void => {
  assert.deepEqual(haze(false, THREE.ShaderLib.points), [true, true]);
});
