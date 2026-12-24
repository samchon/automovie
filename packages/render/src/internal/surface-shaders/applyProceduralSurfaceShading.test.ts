import { AutoMovieGeometryMaterial } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieProceduralSurface } from "@automovie/interface";
import * as THREE from "three";

import { compileMaterialShaderSource } from "../test/render/compileMaterialShaderSource";
import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import { applyProceduralSurfaceShading } from "./applyProceduralSurfaceShading";
import { PROCEDURAL_NOISE_GLSL } from "./PROCEDURAL_NOISE_GLSL";
import { proceduralPatternGlsl } from "./proceduralPatternGlsl";

const surface: IAutoMovieProceduralSurface = {
  pattern: { type: "coordinate", direction: { x: 4, y: 5, z: 6 } },
  seed: 3,
  scale: 0.2,
  colors: [
    { r: 0.1, g: 0.2, b: 0.3, a: null, hex: null },
    { r: 0.7, g: 0.6, b: 0.5, a: null, hex: null },
  ],
  roughness: { atZero: 0.4, atOne: 0.9 },
  relief: 0.01,
};

function compile(value: IAutoMovieProceduralSurface): [THREE.MeshStandardMaterial, IAutoMovieRenderMaterialShaderSource] {
  const material: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
  applyProceduralSurfaceShading(material, value);
  return [material, compileMaterialShaderSource(material, THREE.ShaderLib.standard)];
}

describe("applyProceduralSurfaceShading", (): void => {
  test("binds the surface's and its pattern's values once", (): void => {
    const [material, shader] = compile(surface);
    const u: Record<string, THREE.IUniform> = shader.uniforms;
    assert.equal(material.userData.procedural, surface);
    assert.deepEqual([u.uProceduralSeed?.value, u.uProceduralScale?.value, u.uProceduralRelief?.value], [3, 0.2, 0.01]);
    assert.deepEqual(u.uProceduralValues?.value, [4, 5, 6]);
    assert.deepEqual([u.uProceduralColor0?.value.toArray(), u.uProceduralColor1?.value.toArray()], [[0.1, 0.2, 0.3], [0.7, 0.6, 0.5]]);
    assert.deepEqual(u.uProceduralRoughness?.value.toArray(), [0.4, 0.9]);
    assert.equal(u.uProceduralUvTransform, undefined);
  });

  test("shares a program between patterns that differ only in their numbers", (): void => {
    const key = (value: IAutoMovieProceduralSurface): string => compile(value)[0].customProgramCacheKey();
    const own: string = key(surface);
    assert.equal(key({ ...surface, pattern: { type: "coordinate", direction: { x: 1, y: 2, z: 3 } }, seed: 8, scale: 2, relief: 0 }), own);
    assert.notEqual(key({ ...surface, pattern: { type: "sum", of: [surface.pattern, surface.pattern] } }), own);
  });

  test("samples the object-space position, then sets colour, roughness and bump from one pattern value", (): void => {
    const [, shader] = compile(surface);
    assert.ok(shader.vertexShader.includes("#include <begin_vertex>\nvAutoMovieProceduralPoint = position;"));
    assert.ok(shader.fragmentShader.includes(PROCEDURAL_NOISE_GLSL));
    assert.ok(shader.fragmentShader.includes(proceduralPatternGlsl(surface.pattern).source));
    const value: number = shader.fragmentShader.indexOf("float autoMovieProceduralValue = autoMovieProceduralPattern( vAutoMovieProceduralPoint );");
    const colour: number = shader.fragmentShader.indexOf("diffuseColor.rgb = mix( uProceduralColor0, uProceduralColor1, autoMovieProceduralValue );");
    const roughness: number = shader.fragmentShader.indexOf("roughnessFactor = mix( uProceduralRoughness.x, uProceduralRoughness.y, autoMovieProceduralValue );");
    const bump: number = shader.fragmentShader.indexOf("normal = autoMovieProceduralBump(");
    assert.ok(value > 0 && value < colour && colour < roughness && roughness < bump);
    assert.equal(shader.fragmentShader.split("autoMovieProceduralPattern( vAutoMovieProceduralPoint )").length, 2);
  });

  test("samples a pattern piece through its UV transform and tile, offset only for a module sheet", (): void => {
    const piece: IAutoMovieProceduralSurface.IPiece = {
      sheet: "face",
      tile: { u: 2, v: 3 },
      transform: { id: "panel", offset: { x: 0.5, y: 0 }, scale: { x: 1, y: 1 }, rotationDeg: 90 },
    };
    const [material, shader] = compile({ ...surface, piece });
    const u: Record<string, THREE.IUniform> = shader.uniforms;
    // A quarter turn takes uv (1, 0) to (cos 90°, −sin 90°) plus the offset.
    const turned: THREE.Vector3 = new THREE.Vector3(1, 0, 1).applyMatrix3(u.uProceduralUvTransform?.value);
    assert.ok(Math.abs(turned.x - 0.5) < 1e-12 && Math.abs(turned.y + 1) < 1e-12);
    assert.deepEqual([u.uProceduralTile?.value.toArray(), u.uProceduralPieceOffset?.value.toArray()], [[2, 3], [0, 0, 0]]);
    // Its program reads other attributes than that of the same pattern without a piece.
    assert.notEqual(material.customProgramCacheKey(), compile(surface)[0].customProgramCacheKey());
    assert.ok(shader.vertexShader.includes("dot( position, normal ) ) + uProceduralPieceOffset;"));
    const [, module] = compile({ ...surface, piece: { ...piece, sheet: "module" } });
    assert.deepEqual(
      module.uniforms.uProceduralPieceOffset?.value.toArray(),
      AutoMovieGeometryMaterial.proceduralPieceOffset(3, "panel", 0.2),
    );
  });
});
