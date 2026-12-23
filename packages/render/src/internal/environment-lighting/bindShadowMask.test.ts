import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { BLENDED_PROJECTIONS } from "./BLENDED_PROJECTIONS";
import { bindShadowMask } from "./bindShadowMask";

test("draws each group of a mixed mesh with the light its material lets by", (): void => {
  const wall: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
  const pane: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.25 });
  const glass: THREE.MeshPhysicalMaterial = new THREE.MeshPhysicalMaterial({ transmission: 0.9 });
  const geometry: THREE.BoxGeometry = new THREE.BoxGeometry();
  const house: THREE.Mesh = new THREE.Mesh(geometry, [wall, pane, glass, wall, wall, wall]);
  const renderer: THREE.WebGLRenderer = {
    state: { useProgram: (): boolean => true },
  } as unknown as THREE.WebGLRenderer;
  const camera: THREE.Camera = new THREE.Camera();
  bindShadowMask(house);
  for (const [depth, base] of [
    [BLENDED_PROJECTIONS.depth, THREE.ShaderLib.depth],
    [BLENDED_PROJECTIONS.distance, THREE.ShaderLib.distance],
  ] as const) {
    function draw(index: number): void {
      house.onBeforeShadow(
        renderer, new THREE.Scene(), camera, camera, geometry, depth,
        geometry.groups[index] as unknown as THREE.Group,
      );
    }
    draw(1);
    const shader: THREE.WebGLProgramParametersWithUniforms = {
      vertexShader: base.vertexShader,
      fragmentShader: base.fragmentShader,
      uniforms: {},
    } as unknown as THREE.WebGLProgramParametersWithUniforms;
    depth.onBeforeCompile(shader, renderer);
    const passing: THREE.IUniform = shader.uniforms.automovieShadowPassing!;
    assert.deepEqual([depth.opacity, passing.value], [0.25, 0]);
    draw(2);
    assert.deepEqual([depth.opacity, passing.value], [1, 0.9]);
    draw(0);
    assert.deepEqual([depth.opacity, passing.value], [1, -1]);
    assert.match(shader.fragmentShader, /<alphatest_fragment>[^#]*automovieBayer8\(gl_FragCoord\.xy\)[^#]*discard/u);
  }
});
