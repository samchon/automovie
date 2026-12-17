import type * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import { isMeshNormalMaterial } from "../three-kinds/isMeshNormalMaterial";
import { isShaderMaterial } from "../three-kinds/isShaderMaterial";
import type { IBaseColorSource } from "./IBaseColorSource";
import { addRenderShaderPatch } from "./addRenderShaderPatch";
import { applyMaskCoverage } from "./applyMaskCoverage";

/**
 * Snapshot a beauty slot's cutout for a structural pass. The original owns
 * the textures. Keep their channels and transforms, never their colour.
 * Inverted hulls have their own back-face rule even for double-sided cards.
 */
export function applyGuideCoverage(
  source: IBaseColorSource,
  target: THREE.Material,
  shell: boolean = false,
): void {
  target.visible = source.visible;
  if (!shell) target.side = source.side;
  if (source.alphaTest <= 0) return;
  const map: THREE.Texture | null = source.map ?? null;
  const alphaMap: THREE.Texture | null = source.alphaMap ?? null;
  Object.assign(target, {
    map,
    alphaMap,
    opacity: source.opacity,
    alphaTest: source.alphaTest,
    vertexColors: source.vertexColors,
  });
  if (isMeshNormalMaterial(target)) {
    addRenderShaderPatch(target, {
      key: "automovie-normal-mask",
      apply: (shader: IAutoMovieRenderMaterialShaderSource): void =>
        applyMaskCoverage(shader, "normal"),
    });
  } else if (isShaderMaterial(target)) {
    // Three refreshes common uniforms for built-ins only. Depth and shell
    // programs borrow the matrices, including user-supplied static matrices.
    Object.assign(target.uniforms, {
      opacity: { value: source.opacity },
      alphaTest: { value: source.alphaTest },
      map: { value: map },
      mapTransform: { value: map?.matrix },
      alphaMap: { value: alphaMap },
      alphaMapTransform: { value: alphaMap?.matrix },
    });
    target.onBeforeRender = (): void => {
      if (map?.matrixAutoUpdate) map.updateMatrix();
      if (alphaMap !== map && alphaMap?.matrixAutoUpdate)
        alphaMap.updateMatrix();
    };
    target.vertexShader = target.vertexShader
      .replace("#include <common>", "#include <common>\n#include <batching_pars_vertex>\n#include <uv_pars_vertex>")
      .replace("#include <morphinstance_vertex>", "#include <uv_vertex>\n#include <morphinstance_vertex>");
    target.fragmentShader = [
      "uniform float opacity;",
      "#include <uv_pars_fragment>",
      target.fragmentShader.replace("#include <clipping_planes_fragment>",
        "vec4 diffuseColor = vec4(1.0, 1.0, 1.0, opacity);\n#include <clipping_planes_fragment>"),
    ].join("\n");
    applyMaskCoverage(target, "guide");
  } else if (target.colorWrite && !target.transparent) {
    // Basic materials use the palette as RGB. A vertex may carry alpha
    // alongside a completely unrelated tint. Preserve per-instance IDs.
    addRenderShaderPatch(target, {
      key: "automovie-palette-mask",
      apply: (shader: IAutoMovieRenderMaterialShaderSource): void => {
        shader.vertexShader = shader.vertexShader.replace("#include <morphcolor_vertex>", [
          "#include <morphcolor_vertex>",
          "#if defined(USE_COLOR) || defined(USE_COLOR_ALPHA)",
          "  vColor.rgb = vec3(1.0);",
          "  #ifdef USE_INSTANCING_COLOR",
          "    vColor.rgb *= instanceColor.rgb;",
          "  #endif",
          "#endif",
        ].join("\n"));
        shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", [
          "#ifdef USE_MAP",
          "  diffuseColor.a *= texture2D(map, vMapUv).a;",
          "#endif",
        ].join("\n"));
      },
    });
  }
}
