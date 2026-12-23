import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import { editShader } from "../shader-program/editShader";

/**
 * Compose Three's mask operations in MeshPhysicalMaterial order. Normal
 * and custom guide shaders lack the map and discard chunks. Packed depth and distance start
 * with alpha one, even though WebGLMaterials supplies the opacity uniform.
 */
export function applyMaskCoverage(
  shader: IAutoMovieRenderMaterialShaderSource,
  pass: "normal" | "guide" | "shadow",
): void {
  shader.vertexShader = editShader(shader.vertexShader, [
    { place: "uv_pars_vertex", after: "#include <color_pars_vertex>" },
    { place: "uv_vertex", after: "#include <color_vertex>" },
    { place: "morphinstance_vertex", after: "#include <morphcolor_vertex>" },
  ]);
  shader.fragmentShader = editShader(shader.fragmentShader, [{
    place: "uv_pars_fragment",
    after: [
      "#include <color_pars_fragment>",
      ...(pass !== "shadow" ? [
        "#include <map_pars_fragment>",
        "#include <alphamap_pars_fragment>",
        "#include <alphatest_pars_fragment>",
      ] : [
        "#ifndef DEPTH_PACKING",
        "uniform float opacity;",
        "#elif DEPTH_PACKING != 3200",
        "uniform float opacity;",
        "#endif",
      ]),
    ].join("\n"),
  }, pass !== "shadow"
    ? {
      place: pass === "guide" ? "clipping_planes_fragment" : "normal_fragment_begin",
      before: [
        "#include <map_fragment>",
        "#include <color_fragment>",
        "#include <alphamap_fragment>",
        "#include <alphatest_fragment>",
      ].join("\n"),
    }
    : {
      place: "map_fragment",
      before: "diffuseColor.a = opacity;",
      after: "#include <color_fragment>",
    },
  ]);
}
