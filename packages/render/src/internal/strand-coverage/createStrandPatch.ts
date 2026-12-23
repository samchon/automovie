import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/material/IAutoMovieRenderMaterialShaderPatch";
import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import type { IStrandCells } from "./IStrandCells";
import { STRAND_OFFSET } from "./STRAND_OFFSET";

/**
 * Teach a material to draw one part of a mesh of strands.
 *
 * A strand thinner than the distance between a pixel's samples falls between
 * them: some pixels miss it and leave a gap, others give it a whole sample and
 * leave a bright grain. Such a piece is widened to half a pixel, which four
 * samples always meet, and blended by its true width over the drawn one, so the
 * light and the background it covers stay the same. A wider piece keeps its
 * width and writes depth.
 *
 * Varyings are read at the centroid of the covered samples. A thin triangle
 * otherwise extrapolates its normal and colour outside itself.
 *
 * @param part `solid` draws the pieces at least half a pixel wide and drops the
 *   others; `thin` draws those others.
 * @reference Embree (Apache-2.0), doc/src/api/rtcSetGeometryMaxRadiusScale.md: a curve's radius grows to a minimum width in pixels and its opacity falls by the same ratio; https://github.com/RenderKit/embree
 * @reference TressFX (MIT, Copyright (c) 2019 Advanced Micro Devices, Inc.), src/Shaders/TressFXStrands.hlsl and TressFXRendering.hlsl: strand edges moved out in clip space and blended by coverage; https://github.com/GPUOpen-Effects/TressFX
 */
export function createStrandPatch(
  part: "solid" | "thin",
  cells: IStrandCells,
): IAutoMovieRenderMaterialShaderPatch {
  return {
    key: `automovie-strand-${part}`,
    apply: (shader: IAutoMovieRenderMaterialShaderSource): void => {
      Object.assign(shader.uniforms, cells);
      shader.vertexShader = put(
        put(CENTROID_OUT + shader.vertexShader, MAIN, `${VERTEX}\nvoid main() {`),
        "#include <project_vertex>",
        `#include <project_vertex>\n${COVERAGE}${part === "thin" ? WIDEN : ""}`,
      );
      const fragment: string = put(
        put(
          CENTROID_IN + shader.fragmentShader,
          MAIN,
          "varying float vAutomovieStrandCoverage;\nvoid main() {",
        ),
        "#include <clipping_planes_fragment>",
        `#include <clipping_planes_fragment>\nif (vAutomovieStrandCoverage ${part === "thin" ? ">=" : "<"} ${WHOLE}) discard;`,
      );
      shader.fragmentShader =
        part === "thin"
          ? put(
              fragment,
              "#include <opaque_fragment>",
              "diffuseColor.a *= vAutomovieStrandCoverage;\n#include <opaque_fragment>",
            )
          : fragment;
    },
  };

  function put(source: string, at: string | RegExp, text: string): string {
    const result: string = source.replace(at, (): string => text);
    if (result === source)
      throw new Error(`The strand program found no "${at}" to change`);
    return result;
  }
}

const MAIN: RegExp = /void\s+main\s*\(\s*\)\s*\{/u;

/** Interpolated coverage of a piece whose every corner has 1 may round below it. */
const WHOLE: string = "0.999";

const CENTROID_OUT: string = "#undef varying\n#define varying centroid out\n";

const CENTROID_IN: string = "#undef varying\n#define varying centroid in\n";

const VERTEX: string = `attribute vec3 ${STRAND_OFFSET};
uniform float automovieStrandWidth;
uniform float automovieStrandViewport;
varying float vAutomovieStrandCoverage;`;

/** The offset follows the vertex through skin and instance to the view. */
const COVERAGE: string = `vec4 strandSide = vec4(${STRAND_OFFSET} * automovieStrandWidth, 0.0);
#ifdef USE_SKINNING
  strandSide = bindMatrix * strandSide;
  strandSide = bindMatrixInverse * (
    getBoneMatrix(skinIndex.x) * strandSide * skinWeight.x +
    getBoneMatrix(skinIndex.y) * strandSide * skinWeight.y +
    getBoneMatrix(skinIndex.z) * strandSide * skinWeight.z +
    getBoneMatrix(skinIndex.w) * strandSide * skinWeight.w);
#endif
#ifdef USE_BATCHING
  strandSide = batchingMatrix * strandSide;
#endif
#ifdef USE_INSTANCING
  strandSide = instanceMatrix * strandSide;
#endif
strandSide.xyz = (modelViewMatrix * vec4(strandSide.xyz, 0.0)).xyz;
// Half a pixel across is a quarter of a pixel to either side of the centre.
float strandLeast = 0.25 * 2.0 * gl_Position.w / (projectionMatrix[1][1] * automovieStrandViewport);
vAutomovieStrandCoverage = min(1.0, length(strandSide.xyz) / strandLeast);
`;

const WIDEN: string = `if (vAutomovieStrandCoverage > 0.0) {
  mvPosition.xyz += strandSide.xyz * (1.0 / vAutomovieStrandCoverage - 1.0);
  gl_Position = projectionMatrix * mvPosition;
}
`;
