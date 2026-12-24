import { AutoMovieFilmParticleProfile } from "@automovie/film";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { createParticleCoverage } from "./createParticleCoverage";
import { writeParticleCover } from "./writeParticleCover";

describe("the shape of a particle in a shader", (): void => {
  test("writes each step of the profile as a branch", (): void => {
    assert.equal(writeParticleCover(AutoMovieFilmParticleProfile.DEFAULT), [
      "float automovieParticleCover(float radius) {",
      "  if (radius <= 0.28) return 1.0;",
      "  if (radius <= 0.5) return mix(1.0, 0.0, smoothstep(0.28, 0.5, radius));",
      "  return 0.0;",
      "}",
    ].join("\n"));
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
