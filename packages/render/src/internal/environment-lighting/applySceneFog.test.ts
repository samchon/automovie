import { AutoMovieFilmLighting } from "@automovie/film";
import type { IAutoMovieFog } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { applySceneFog } from "./applySceneFog";

const color: IAutoMovieFog["color"] = { r: 0.5, g: 0.25, b: 0.75, a: null, hex: null };

test("keeps the squared law for a fog that declares no medium", (): void => {
  const scene: THREE.Scene = new THREE.Scene();
  applySceneFog(scene, { density: 0.05, color });
  assert.ok(scene.fog instanceof THREE.FogExp2);
  assert.equal(scene.fog.density, 0.05);
  assert.deepEqual(scene.fog.color.toArray(), [0.5, 0.25, 0.75]);
  applySceneFog(scene, null);
  assert.equal(scene.fog, null);
});

test("draws a medium by the law of film, along the ray", (): void => {
  const scene: THREE.Scene = new THREE.Scene();
  const fog: IAutoMovieFog = { density: 5, color, medium: { absorption: 0.01, scattering: 0.03 } };
  applySceneFog(scene, fog);
  applySceneFog(scene, fog);
  assert.ok(scene.fog instanceof THREE.Fog);
  assert.deepEqual(scene.fog.color.toArray(), [0.5, 0.25, 0.75]);
  // The shader passes exp(near * length), with the length of (3, 0, 4).
  assert.equal(Math.exp(scene.fog.near * 5), AutoMovieFilmLighting.transmittance(fog, 4, 5));
  const { fog_vertex, fog_fragment, fog_pars_vertex, fog_pars_fragment } = THREE.ShaderChunk;
  assert.equal(fog_fragment.split("exp( fogNear * length( vFogView ) )").length, 2);
  assert.equal(fog_vertex.split("vFogView = mvPosition.xyz;").length, 2);
  for (const pars of [fog_pars_vertex, fog_pars_fragment]) assert.equal(pars.split("varying vec3 vFogView;").length, 2);

  applySceneFog(scene, { ...fog, medium: { absorption: 0, scattering: 0 } });
  assert.equal(scene.fog, null);
});
