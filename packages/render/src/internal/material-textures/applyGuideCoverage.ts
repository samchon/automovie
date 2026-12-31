import type * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import { editShader } from "../shader-program/editShader";
import { isMeshNormalMaterial } from "../three-kinds/isMeshNormalMaterial";
import { isShaderMaterial } from "../three-kinds/isShaderMaterial";
import type { IBaseColorSource } from "./IBaseColorSource";
import { addRenderShaderPatch } from "./addRenderShaderPatch";
import { applyMaskCoverage } from "./applyMaskCoverage";

/**
 * Snapshot a beauty slot's cutout for a structural pass. The original owns
 * the textures. Keep their channels and transforms, never their colour.
 *
 * @param cutout Whether the pass reads a mask, including a custom discard.
 */
export function applyGuideCoverage(
  source: IBaseColorSource,
  target: THREE.Material,
  cutout: boolean = source.alphaTest > 0,
): void {
  target.visible = source.visible;
  target.side = source.side;
  // What lies on a surface is drawn before it in every pass.
  target.polygonOffset = source.polygonOffset;
  target.polygonOffsetFactor = source.polygonOffsetFactor;
  target.polygonOffsetUnits = source.polygonOffsetUnits;
  if (!cutout) return;
  const map: THREE.Texture | null = source.map ?? null;
  const alphaMap: THREE.Texture | null = source.alphaMap ?? null;
  const slot: IBaseColorSource = Object.assign(target, {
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
    // Three refreshes common uniforms for built-ins only. Depth and outline
    // programs borrow the matrices, including user-supplied static matrices.
    Object.assign(target.uniforms, {
      opacity: { value: source.opacity },
      alphaTest: { value: source.alphaTest },
      map: { value: map },
      mapTransform: { value: map?.matrix },
      alphaMap: { value: alphaMap },
      alphaMapTransform: { value: alphaMap?.matrix },
    });
    // A depth pass still fits its range to the camera of each draw.
    const prepare: THREE.Material["onBeforeRender"] = target.onBeforeRender;
    target.onBeforeRender = (renderer, scene, camera, geometry, object, group): void => {
      prepare.call(target, renderer, scene, camera, geometry, object, group);
      // A reused slot may borrow a different picture with the same program.
      const { map, alphaMap }: IBaseColorSource = slot;
      if (map !== target.uniforms.map!.value) {
        target.uniforms.map!.value = map;
        target.uniforms.mapTransform!.value = map?.matrix;
      }
      if (alphaMap !== target.uniforms.alphaMap!.value) {
        target.uniforms.alphaMap!.value = alphaMap;
        target.uniforms.alphaMapTransform!.value = alphaMap?.matrix;
      }
      if (map?.matrixAutoUpdate) map.updateMatrix();
      if (alphaMap !== map && alphaMap?.matrixAutoUpdate)
        alphaMap.updateMatrix();
    };
    target.fragmentShader = [
      "uniform float opacity;",
      "#include <uv_pars_fragment>",
      editShader(target.fragmentShader, [{
        place: "clipping_planes_fragment",
        before: "vec4 diffuseColor = vec4(1.0, 1.0, 1.0, opacity);",
      }]),
    ].join("\n");
    applyMaskCoverage(target, "guide");
  } else if (target.colorWrite && !target.transparent) {
    // Basic materials use the palette as RGB. A vertex may carry alpha
    // alongside a completely unrelated tint. Preserve per-instance IDs.
    addRenderShaderPatch(target, {
      key: "automovie-palette-mask",
      apply: (shader: IAutoMovieRenderMaterialShaderSource): void => {
        shader.vertexShader = editShader(shader.vertexShader, [{ place: "morphcolor_vertex", after: [
          "#if defined(USE_COLOR) || defined(USE_COLOR_ALPHA)",
          "  vColor.rgb = vec3(1.0);",
          "  #ifdef USE_INSTANCING_COLOR",
          "    vColor.rgb *= instanceColor.rgb;",
          "  #endif",
          "#endif",
        ].join("\n") }]);
        shader.fragmentShader = editShader(shader.fragmentShader, [
          { place: "mapSample", replace: "diffuseColor.a *= sampledDiffuseColor.a;" },
        ]);
      },
    });
  }
}
