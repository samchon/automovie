import { AutoMovieFilmParticleProfile } from "@automovie/film";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieCompiledEffect, IAutoMovieEffectRecipe } from "@automovie/interface";

import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { createParticleCoverage } from "./createParticleCoverage";
import { createParticleMaterial } from "./createParticleMaterial";
import { writeParticleCover } from "./writeParticleCover";

describe("the shape of a particle in a shader", (): void => {
  test("tests each radius of the profile in turn, and writes whole numbers as floats", (): void => {
    const cover: string = writeParticleCover([{ radius: 0.25, cover: 1 }, { radius: 1, cover: 0.5 }, { radius: 2, cover: 0 }]);
    assert.deepEqual([...cover.matchAll(/radius <= ([\d.]+)/gu)].map(([, radius]) => radius), ["0.25", "1.0", "2.0"]);
    // GLSL ES converts no integer to a float by itself.
    assert.doesNotMatch(cover, /(?<![\d.])\d+(?![\d.])/u);
  });

  test("blends plain colour in any order and lets a material keep its depth", (): void => {
    function effect(particle: Partial<IAutoMovieEffectRecipe.IParticle>): IAutoMovieCompiledEffect {
      return { id: "leaves", recipe: { motion: {}, particle: { color: "#204060", ...particle } } } as unknown as IAutoMovieCompiledEffect;
    }
    const plain = createParticleMaterial(effect({}), AutoMovieFilmParticleProfile.DEFAULT, () => undefined);
    assert.ok(plain instanceof THREE.MeshBasicMaterial);
    assert.deepEqual([plain.transparent, plain.depthWrite, plain.alphaHash, plain.color.getHexString()], [true, false, false, "204060"]);

    const leaf: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({ color: "#80a040" });
    const matter = createParticleMaterial(effect({ material: "leaf" }), null, (id) => id === "leaf" ? leaf : undefined);
    assert.ok(matter instanceof THREE.MeshStandardMaterial && matter !== leaf);
    assert.deepEqual([matter.transparent, matter.depthWrite, matter.alphaHash, matter.side], [false, true, true, THREE.DoubleSide]);
    assert.ok(matter.color.equals(leaf.color));
    const missing = createParticleMaterial(effect({ material: "none" }), null, () => undefined);
    assert.deepEqual(readDrawFaults(missing).map(({ code }) => code), ["material-missing"]);

    for (const [material, lib] of [[plain, THREE.ShaderLib.basic], [matter, THREE.ShaderLib.standard]] as const) {
      const shader = { vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader, uniforms: {} };
      material.onBeforeCompile(shader as unknown as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
      const [share, hash] = ["diffuseColor.a *= vAutomovieOpacity", "#include <alphahash_fragment>"].map((text) => shader.fragmentShader.indexOf(text));
      assert.ok(share! >= 0 && share! < hash!);
      material.dispose();
    }
  });

  test("cuts the materials of the guide passes", (): void => {
    for (const [material, lib] of [
      [new THREE.MeshBasicMaterial(), THREE.ShaderLib.basic],
      [new THREE.MeshNormalMaterial(), THREE.ShaderLib.normal],
      [new THREE.MeshDepthMaterial(), THREE.ShaderLib.depth],
    ] as const) {
      createParticleCoverage(AutoMovieFilmParticleProfile.DEFAULT).install(material);
      const shader = { vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader, uniforms: {} };
      material.onBeforeCompile(shader as unknown as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
      assert.match(shader.vertexShader, /void main\(\) \{\nvAutomovieParticleAlpha = automovieOpacity;/u);
      assert.match(shader.fragmentShader, /void main\(\) \{\nif \(vAutomovieParticleAlpha .* discard;/u);
      material.dispose();
    }
  });
});
