import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { bindShadowMask } from "../environment-lighting/bindShadowMask";
import { readMaterialShaderPatches } from "../material-textures/readMaterialShaderPatches";
import { compileMaterialShaderSource } from "../test/render/compileMaterialShaderSource";
import { MASK_EDGE_UNIFORM } from "./MASK_EDGE_UNIFORM";
import { drawWithMaskEdges } from "./drawWithMaskEdges";

/** What a scene of cards is during and after a draw. The picture needs a GPU. */
describe("drawWithMaskEdges", (): void => {
  function stage(samples: number, clearAlpha: number): {
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    card: THREE.MeshStandardMaterial;
    glass: THREE.MeshStandardMaterial;
    solid: THREE.MeshStandardMaterial;
  } {
    const target: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(4, 4, { samples });
    const card = new THREE.MeshStandardMaterial({ alphaTest: 0.3 });
    const glass = new THREE.MeshStandardMaterial({ alphaTest: 0.3, transparent: true });
    const solid = new THREE.MeshStandardMaterial();
    const scene: THREE.Scene = new THREE.Scene();
    for (const material of [card, glass, solid])
      scene.add(new THREE.Mesh(new THREE.PlaneGeometry(), material));
    return {
      renderer: {
        getRenderTarget: () => target,
        getClearAlpha: () => clearAlpha,
      } as unknown as THREE.WebGLRenderer,
      scene, card, glass, solid,
    };
  }

  test("shares the samples of a cut-out card alone, and only during the draw", (): void => {
    const { renderer, scene, card, glass, solid } = stage(4, 1);
    let edge: number = -1;
    drawWithMaskEdges(renderer, scene, (): void => { edge = MASK_EDGE_UNIFORM.value; });
    assert.equal(edge, 1);
    assert.equal(MASK_EDGE_UNIFORM.value, 0);
    assert.deepEqual(
      [card, glass, solid].map((one) => one.alphaToCoverage),
      [true, false, false],
    );
    // The colour replaces what is there, and the frame keeps the larger alpha.
    assert.deepEqual(
      [card.blendSrc, card.blendDst, card.blendEquationAlpha],
      [THREE.OneFactor, THREE.ZeroFactor, THREE.MaxEquation],
    );
    const { fragmentShader, uniforms } = compileMaterialShaderSource(card);
    assert.equal(uniforms.automovieMaskEdge, MASK_EDGE_UNIFORM);
    assert.ok(!fragmentShader.includes("#include <alphatest_fragment>"));

    // A second draw compiles nothing again.
    const { version } = card;
    drawWithMaskEdges(renderer, scene, (): void => {});
    assert.equal(card.version, version);
    assert.equal(readMaterialShaderPatches(card).length, 1);

    const failure: Error = new Error("lost");
    assert.throws(
      (): void => drawWithMaskEdges(renderer, scene, (): void => { throw failure; }),
      failure,
    );
    assert.equal(MASK_EDGE_UNIFORM.value, 0);
  });

  test("keeps the hard cut without samples and over a transparent clear", (): void => {
    for (const [samples, alpha, background, expected] of [
      [0, 1, null, 0],
      [4, 0, null, 0],
      [4, 0, new THREE.Color(), 1],
    ] as const) {
      const { renderer, scene, card } = stage(samples, alpha);
      scene.background = background;
      let edge: number = -1;
      drawWithMaskEdges(renderer, scene, (): void => { edge = MASK_EDGE_UNIFORM.value; });
      assert.equal(edge, expected);
      assert.equal(card.alphaToCoverage, expected === 1);
    }
  });

  test("leaves a compile hook of the material's own in place", (): void => {
    const { renderer, scene, card } = stage(4, 1);
    const own = (): void => {};
    card.onBeforeCompile = own;
    drawWithMaskEdges(renderer, scene, (): void => {});
    assert.equal(card.onBeforeCompile, own);
    assert.equal(card.alphaToCoverage, false);
  });

  test("casts the shadow of a softened card at its own cutoff", (): void => {
    const { renderer, scene, card } = stage(4, 1);
    drawWithMaskEdges(renderer, scene, (): void => {});
    card.map = new THREE.Texture();
    const mesh: THREE.Mesh = new THREE.Mesh(new THREE.PlaneGeometry(), card);
    bindShadowMask(mesh);
    const camera: THREE.Camera = new THREE.Camera();
    // WebGLShadowMap writes one half for every material that covers samples.
    const depth: THREE.MeshDepthMaterial = new THREE.MeshDepthMaterial({ alphaTest: 0.5, map: card.map });
    mesh.onBeforeShadow(
      { state: { useProgram: (): boolean => true } } as unknown as THREE.WebGLRenderer,
      scene, camera, camera, mesh.geometry, depth, new THREE.Group(),
    );
    assert.equal(depth.alphaTest, 0.3);
  });
});
