import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";

/**
 * Compose Three's mask operations in MeshPhysicalMaterial order. Normal
 * and custom guide shaders lack the map and discard chunks. Packed depth and distance start
 * with alpha one, even though WebGLMaterials supplies the opacity uniform.
 */
export function applyMaskCoverage(
  shader: IAutoMovieRenderMaterialShaderSource,
  pass: "normal" | "guide" | "shadow",
): void {
  shader.vertexShader = shader.vertexShader
    .replace("#include <uv_pars_vertex>", "#include <uv_pars_vertex>\n#include <color_pars_vertex>")
    .replace("#include <uv_vertex>", "#include <uv_vertex>\n#include <color_vertex>")
    .replace(
      "#include <morphinstance_vertex>",
      "#include <morphinstance_vertex>\n#include <morphcolor_vertex>",
    );
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <uv_pars_fragment>",
    [
      "#include <uv_pars_fragment>",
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
  );
  if (pass !== "shadow") {
    const anchor: string = pass === "guide"
      ? "#include <clipping_planes_fragment>"
      : "#include <normal_fragment_begin>";
    shader.fragmentShader = shader.fragmentShader.replace(
      anchor,
      [
        "#include <map_fragment>",
        "#include <color_fragment>",
        "#include <alphamap_fragment>",
        "#include <alphatest_fragment>",
        anchor,
      ].join("\n"),
    );
  } else
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      "diffuseColor.a = opacity;\n#include <map_fragment>\n#include <color_fragment>",
    );
}
