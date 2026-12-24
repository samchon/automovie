import * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/material/IAutoMovieRenderMaterialShaderPatch";
import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import { addRenderShaderPatch } from "../material-textures/addRenderShaderPatch";
import { readMaterialShaderPatches } from "../material-textures/readMaterialShaderPatches";
import { editShader } from "../shader-program/editShader";
import { isShaderMaterial } from "../three-kinds/isShaderMaterial";
import { MASK_EDGE_UNIFORM } from "./MASK_EDGE_UNIFORM";

/**
 * Let a masked material share its edge pixels by samples while
 * `MASK_EDGE_UNIFORM` asks for it, and cut them whole otherwise.
 *
 * The ramp of three.js begins at the cutoff, which thins every card by half a
 * pixel. This one has its middle there, so a card keeps its width. The alpha that
 * picks the samples would also stay in the frame, so the larger alpha is kept: a
 * card over an opaque picture leaves it opaque.
 *
 * A material that is not cut out, blends, or has a program or a compile hook of
 * its own is left as it is. The patch is added once; the state is written at every
 * call, because a copy that follows its source loses it.
 *
 * @reference three.js r187, src/renderers/shaders/ShaderChunk/alphatest_fragment.glsl.js (MIT); https://github.com/mrdoob/three.js
 */
export function softenMaskEdge(material: THREE.Material): void {
  if (
    material.alphaTest <= 0 ||
    material.transparent ||
    isShaderMaterial(material) ||
    (material.blending !== THREE.NormalBlending && !material.alphaToCoverage)
  )
    return;
  const patches: readonly IAutoMovieRenderMaterialShaderPatch[] =
    readMaterialShaderPatches(material);
  if (!patches.some(({ key }): boolean => key === PATCH.key)) {
    if (
      patches.length === 0 &&
      material.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile
    )
      return;
    addRenderShaderPatch(material, PATCH);
  }
  Object.assign(material, STATE);
}

const STATE: Partial<THREE.Material> = {
  alphaToCoverage: true,
  blending: THREE.CustomBlending,
  blendEquation: THREE.AddEquation,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.ZeroFactor,
  blendEquationAlpha: THREE.MaxEquation,
  blendSrcAlpha: THREE.OneFactor,
  blendDstAlpha: THREE.OneFactor,
};

const PATCH: IAutoMovieRenderMaterialShaderPatch = {
  key: "automovie-mask-edge",
  uniforms: { automovieMaskEdge: MASK_EDGE_UNIFORM },
  apply: (shader: IAutoMovieRenderMaterialShaderSource): void => {
    shader.uniforms.automovieMaskEdge = MASK_EDGE_UNIFORM;
    shader.fragmentShader = editShader(shader.fragmentShader, [
      { place: "main", before: "uniform float automovieMaskEdge;" },
      {
        place: "alphatest_fragment",
        replace: [
          "#ifdef USE_ALPHATEST",
          "float automovieMaskWidth = max( fwidth( diffuseColor.a ), 1e-4 );",
          "if ( automovieMaskEdge > 0.5 ) {",
          "\tdiffuseColor.a = clamp( ( diffuseColor.a - alphaTest ) / automovieMaskWidth + 0.5, 0.0, 1.0 );",
          "\tif ( diffuseColor.a <= 0.0 ) discard;",
          "} else {",
          "\tif ( diffuseColor.a < alphaTest ) discard;",
          "\tdiffuseColor.a = 1.0;",
          "}",
          "#else",
          // Three writes an opaque alpha only for a material without coverage.
          "diffuseColor.a = 1.0;",
          "#endif",
        ].join("\n"),
      },
    ]);
  },
};
