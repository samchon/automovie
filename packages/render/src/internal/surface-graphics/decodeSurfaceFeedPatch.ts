import type * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/material/IAutoMovieRenderMaterialShaderPatch";
import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";

/**
 * The shader patch that decodes a feed's sampled picture from sRGB while
 * `encoded.value` is 1, because the film response stage writes its picture
 * encoded for a display, so the screen's white is the graphic's luminance. At 0
 * the target holds the scene's linear light and is read as it is.
 */
export function decodeSurfaceFeedPatch(
  encoded: THREE.IUniform<number>,
): IAutoMovieRenderMaterialShaderPatch {
  return {
    key: "automovie-surface-feed-decode",
    apply: (shader: IAutoMovieRenderMaterialShaderSource): void => {
      shader.uniforms.automovieFeedEncoded = encoded;
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\nuniform float automovieFeedEncoded;",
        )
        .replace(
          "#include <map_fragment>",
          [
            "#ifdef USE_MAP",
            "  vec4 sampledDiffuseColor = texture2D( map, vMapUv );",
            "  if ( automovieFeedEncoded > 0.5 ) sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );",
            "  diffuseColor *= sampledDiffuseColor;",
            "#endif",
          ].join("\n"),
        );
    },
  };
}
