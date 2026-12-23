import { AutoMovieGeometryMaterial, AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import type {
  IAutoMovieMaterialWear,
  IAutoMovieMeasureFeatureEdges,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import { addReadableVertexPatch } from "../material-textures/addReadableVertexPatch";
import type { ISkinRest } from "../scene-assembly/ISkinRest";
import type { ISparseMorphLayout } from "../scene-assembly/ISparseMorphLayout";
import { expandSparseMorphLayout } from "../scene-assembly/expandSparseMorphLayout";
import { readBufferAttribute } from "../scene-assembly/readBufferAttribute";
import { readSkinRest } from "../scene-assembly/readSkinRest";
import { readSparseMorphLayout } from "../scene-assembly/readSparseMorphLayout";
import type { IApplyMaterialWearResult } from "./IApplyMaterialWearResult";
import { PROCEDURAL_NOISE_GLSL } from "./PROCEDURAL_NOISE_GLSL";
import { proceduralFractalGlsl } from "./proceduralFractalGlsl";

/** The arguments of the noise the engine's wear weight reads. */
const WEAR_NOISE: string = proceduralFractalGlsl(
  AutoMovieGeometryMaterial.wearNoise,
  (value: number): string => value.toExponential(),
);
import { WEAR_EDGE_TEXTURE_ROW } from "./WEAR_EDGE_TEXTURE_ROW";

/** Measure feature edges, prepare worn geometry and install its shader patch. */
export function applyWearShading(
  geometry: THREE.BufferGeometry,
  material: THREE.MeshStandardMaterial,
  wear: IAutoMovieMaterialWear,
): IApplyMaterialWearResult {
  const position: THREE.BufferAttribute = readBufferAttribute(
    geometry,
    "position",
  );
  const indices: ArrayLike<number> =
    geometry.index?.array ??
    Array.from(
      { length: position.count },
      (_: unknown, k: number): number => k,
    );
  const reach: number = Math.max(wear.edge?.width ?? 0, wear.grime?.width ?? 0);
  const measured: IAutoMovieMeasureFeatureEdges.IResult =
    AutoMovieGeometryMeshInspectionOperations.measureFeatureEdges({
      positions: position.array,
      indices,
      reach,
    });

  // Edges first, then each triangle's list.
  const lists: number = measured.triangles.reduce(
    (sum: number, list: number[]): number => sum + list.length,
    0,
  );
  const texels: number = Math.max(1, 2 * measured.edges.length + lists);
  const height: number = Math.ceil(texels / WEAR_EDGE_TEXTURE_ROW);
  const data: Float32Array = new Float32Array(
    WEAR_EDGE_TEXTURE_ROW * height * 4,
  );
  measured.edges.forEach(
    (edge: IAutoMovieMeasureFeatureEdges.IEdge, index: number): void => {
      data.set([edge.a.x, edge.a.y, edge.a.z, edge.convex ? 1 : 0], 8 * index);
      data.set([edge.b.x, edge.b.y, edge.b.z, 0], 8 * index + 4);
    },
  );
  const worn: THREE.BufferGeometry =
    geometry.index === null ? geometry.clone() : geometry.toNonIndexed();
  worn.userData = { ...geometry.userData };
  const sourceLayout: ISparseMorphLayout | undefined =
    readSparseMorphLayout(geometry);
  if (sourceLayout !== undefined) {
    // Expand or clone the CSR sparse morph layout onto the non-indexed worn
    // geometry with independent texture ownership so disposing the source
    // geometry leaves the worn layout live.
    const expanded: ISparseMorphLayout = expandSparseMorphLayout(
      sourceLayout,
      geometry.index?.array ?? null,
    );
    worn.userData.automovieMorphLayout = expanded;
    worn.addEventListener("dispose", expanded.dispose);
  }
  // The expanded vertices keep their places in the source's table.
  const rest: ISkinRest | undefined = readSkinRest(geometry);
  if (rest !== undefined) worn.addEventListener("dispose", rest.dispose);
  const list: Float32Array = new Float32Array(
    worn.getAttribute("position").count * 2,
  );
  let cursor: number = 2 * measured.edges.length;
  measured.triangles.forEach((edges: number[], triangle: number): void => {
    for (let corner: number = 0; corner < 3; ++corner)
      list.set([cursor, edges.length], 2 * (3 * triangle + corner));
    for (const edge of edges) data[4 * cursor++] = edge;
  });
  worn.setAttribute("wearList", new THREE.BufferAttribute(list, 2));
  const texture: THREE.DataTexture = new THREE.DataTexture(
    data,
    WEAR_EDGE_TEXTURE_ROW,
    height,
    THREE.RGBAFormat,
    THREE.FloatType,
  );
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;

  const uniforms: Record<string, THREE.IUniform> = {
    uWearEdges: { value: texture },
    uWearSeed: { value: wear.seed },
    uWearReach: { value: reach },
  };
  const layers: ["edge" | "grime", IAutoMovieMaterialWear.ILayer][] = (
    ["edge", "grime"] as const
  ).flatMap(
    (
      name: "edge" | "grime",
    ): ["edge" | "grime", IAutoMovieMaterialWear.ILayer][] =>
      wear[name] === undefined ? [] : [[name, wear[name]!]],
  );
  for (const [name, layer] of layers) {
    const prefix: string = name === "edge" ? "uWearEdge" : "uWearGrime";
    uniforms[`${prefix}Color`] = {
      value: new THREE.Vector3(layer.color.r, layer.color.g, layer.color.b),
    };
    uniforms[`${prefix}Roughness`] = { value: layer.roughness };
    uniforms[`${prefix}Width`] = { value: layer.width };
    uniforms[`${prefix}Amount`] = { value: layer.amount };
  }
  function weight(name: "edge" | "grime"): string {
    const prefix: string = name === "edge" ? "uWearEdge" : "uWearGrime";
    const distance: string = name === "edge" ? "d.x" : "d.y";
    return wear[name] === undefined
      ? "0.0"
      : `smoothstep( 1.0 - ${prefix}Amount, 1.0, clamp( 1.0 - ${distance} / ${prefix}Width, 0.0, 1.0 ) ) * ( 0.5 + 0.5 * autoMovieProceduralFractal( uWearSeed, ${WEAR_NOISE}, vWearPoint / ${prefix}Width ) )`;
  }
  material.userData.wear = wear;
  addReadableVertexPatch(material, {
    key: `automovie-wear-${wear.edge === undefined ? "" : "e"}${wear.grime === undefined ? "" : "g"}`,
    uniforms,
    apply: (shader: IAutoMovieRenderMaterialShaderSource): void => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          [
            "#include <common>",
            "attribute vec2 wearList;",
            "flat varying vec2 vWearList;",
            "varying vec3 vWearPoint;",
          ].join("\n"),
        )
        .replace(
          "#include <begin_vertex>",
          [
            "#include <begin_vertex>",
            "vWearList = wearList;",
            "vWearPoint = position;",
          ].join("\n\t"),
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          [
            "#include <common>",
            PROCEDURAL_NOISE_GLSL,
            "uniform highp sampler2D uWearEdges;",
            "uniform uint uWearSeed;",
            "uniform float uWearReach;",
            ...layers.flatMap(
              ([name]: [
                "edge" | "grime",
                IAutoMovieMaterialWear.ILayer,
              ]): string[] => {
                const prefix: string =
                  name === "edge" ? "uWearEdge" : "uWearGrime";
                return [
                  `uniform vec3 ${prefix}Color;`,
                  `uniform float ${prefix}Roughness;`,
                  `uniform float ${prefix}Width;`,
                  `uniform float ${prefix}Amount;`,
                ];
              },
            ),
            "flat varying vec2 vWearList;",
            "varying vec3 vWearPoint;",
            "vec4 autoMovieWearTexel( int index ) {",
            `\treturn texelFetch( uWearEdges, ivec2( index % ${WEAR_EDGE_TEXTURE_ROW}, index / ${WEAR_EDGE_TEXTURE_ROW} ), 0 );`,
            "}",
            // Distances to the nearest convex (x) and concave (y) listed edge,
            // capped at the reach, as featureEdgeDistance computes them.
            "vec2 autoMovieWearDistances() {",
            "\tint offset = int( vWearList.x + 0.5 );",
            "\tint count = int( vWearList.y + 0.5 );",
            "\tvec2 d = vec2( uWearReach );",
            "\tfor ( int k = 0; k < count; ++ k ) {",
            "\t\tint edge = int( autoMovieWearTexel( offset + k ).r + 0.5 );",
            "\t\tvec4 a = autoMovieWearTexel( 2 * edge );",
            "\t\tvec3 b = autoMovieWearTexel( 2 * edge + 1 ).xyz;",
            "\t\tvec3 ab = b - a.xyz;",
            "\t\tfloat t = clamp( dot( vWearPoint - a.xyz, ab ) / max( dot( ab, ab ), 1e-30 ), 0.0, 1.0 );",
            "\t\tfloat distance = length( vWearPoint - ( a.xyz + t * ab ) );",
            "\t\tif ( a.w > 0.5 ) d.x = min( d.x, distance );",
            "\t\telse d.y = min( d.y, distance );",
            "\t}",
            "\treturn d;",
            "}",
            "vec2 autoMovieWearWeights() {",
            "\tvec2 d = autoMovieWearDistances();",
            `\treturn vec2( ${weight("edge")}, ${weight("grime")} );`,
            "}",
          ].join("\n"),
        )
        .replace(
          "#include <alphamap_fragment>",
          [
            "vec2 autoMovieWear = autoMovieWearWeights();",
            ...(wear.edge === undefined
              ? []
              : [
                  "diffuseColor.rgb = mix( diffuseColor.rgb, uWearEdgeColor, autoMovieWear.x );",
                ]),
            ...(wear.grime === undefined
              ? []
              : [
                  "diffuseColor.rgb = mix( diffuseColor.rgb, uWearGrimeColor, autoMovieWear.y );",
                ]),
            "#include <alphamap_fragment>",
          ].join("\n\t"),
        )
        .replace(
          "#include <metalnessmap_fragment>",
          [
            ...(wear.edge === undefined
              ? []
              : [
                  "roughnessFactor = mix( roughnessFactor, uWearEdgeRoughness, autoMovieWear.x );",
                ]),
            ...(wear.grime === undefined
              ? []
              : [
                  "roughnessFactor = mix( roughnessFactor, uWearGrimeRoughness, autoMovieWear.y );",
                ]),
            "#include <metalnessmap_fragment>",
          ].join("\n\t"),
        );
    },
  });
  return { geometry: worn, texture };
}
