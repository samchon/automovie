import {
  AutoMovieGeometryMaterial,
  AutoMovieGeometryMeshInspectionOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieMaterialWear,
  IAutoMovieMeasureFeatureEdges,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import { addReadableVertexPatch } from "../material-textures/addReadableVertexPatch";
import type { ISkinRest } from "../scene-assembly/ISkinRest";
import type { ISkinSlopes } from "../scene-assembly/ISkinSlopes";
import type { ISparseMorphLayout } from "../scene-assembly/ISparseMorphLayout";
import { expandSparseMorphLayout } from "../scene-assembly/expandSparseMorphLayout";
import { readBufferAttribute } from "../scene-assembly/readBufferAttribute";
import { readSkinRest } from "../scene-assembly/readSkinRest";
import { readSkinSlopes } from "../scene-assembly/readSkinSlopes";
import { readSparseMorphLayout } from "../scene-assembly/readSparseMorphLayout";
import { editShader } from "../shader-program/editShader";
import type { IApplyMaterialWearResult } from "./IApplyMaterialWearResult";
import { PROCEDURAL_NOISE_GLSL } from "./PROCEDURAL_NOISE_GLSL";
import { WEAR_EDGE_TEXTURE_ROW } from "./WEAR_EDGE_TEXTURE_ROW";
import { proceduralFractalGlsl } from "./proceduralFractalGlsl";

/**
 * Measure the feature edges that the layers read, prepare worn geometry and
 * install the shader patch, which lays the layers over the surface in order.
 */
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
  const layers: readonly IAutoMovieMaterialWear.ILayer[] = wear.layers;
  const reach: number = layers.reduce(
    (most: number, { at, width }): number =>
      at === "convex" || at === "concave" ? Math.max(most, width) : most,
    0,
  );
  const measured: IAutoMovieMeasureFeatureEdges.IResult =
    reach === 0
      ? { edges: [], triangles: [], reach }
      : AutoMovieGeometryMeshInspectionOperations.measureFeatureEdges({
          positions: position.array,
          indices,
          reach,
          angle: wear.angle,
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
  const slopes: ISkinSlopes | undefined = readSkinSlopes(geometry);
  if (slopes !== undefined) worn.addEventListener("dispose", slopes.dispose);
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
  layers.forEach((layer, i: number): void => {
    uniforms[`uWearColor${i}`] = {
      value: new THREE.Vector3(layer.color.r, layer.color.g, layer.color.b),
    };
    uniforms[`uWearRoughness${i}`] = { value: layer.roughness };
    uniforms[`uWearWidth${i}`] = { value: layer.width };
    uniforms[`uWearAmount${i}`] = { value: layer.amount };
    if (layer.at === "facing")
      uniforms[`uWearToward${i}`] = {
        value: new THREE.Vector3().copy(layer.toward ?? { x: 0, y: 1, z: 0 })
          .normalize(),
      };
  });
  function weight(layer: IAutoMovieMaterialWear.ILayer, i: number): string {
    const { at } = layer;
    const noise: string = `( 0.5 + 0.5 * autoMovieProceduralFractal( uWearSeed, ${noiseOf(layer)}, vWearPoint / uWearWidth${i} ) )`;
    function cover(share: string): string {
      return `autoMovieWearCoverage( ${share}, uWearAmount${i} )`;
    }
    if (at === "everywhere") return cover(noise);
    if (at === "facing")
      return `${cover(`dot( normalize( vWearNormal ), uWearToward${i} )`)} * ${noise}`;
    return `autoMovieWearBand( autoMovieWearEdge.${at === "convex" ? "x" : "y"}, uWearAmount${i}, uWearWidth${i} ) * ${noise}`;
  }
  material.userData.wear = wear;
  addReadableVertexPatch(material, {
    // The octaves are text of the program, and so belong to its key.
    key: `automovie-wear:${layers
      .map((layer): string =>
        layer.noise === undefined ? layer.at : `${layer.at}(${noiseOf(layer)})`,
      )
      .join(",")}`,
    uniforms,
    apply: (shader: IAutoMovieRenderMaterialShaderSource): void => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = editShader(shader.vertexShader, [
        {
          place: "common",
          after: "attribute vec2 wearList;\nflat varying vec2 vWearList;\nvarying vec3 vWearPoint;\nvarying vec3 vWearNormal;",
        },
        { place: "begin_vertex", after: "vWearList = wearList;\nvWearPoint = position;\nvWearNormal = normal;" },
      ]);
      shader.fragmentShader = editShader(shader.fragmentShader, [
        {
          place: "common",
          after: [
            PROCEDURAL_NOISE_GLSL,
            "uniform highp sampler2D uWearEdges;",
            "uniform uint uWearSeed;",
            "uniform float uWearReach;",
            ...layers.flatMap(({ at }, i: number): string[] => [
              `uniform vec3 uWearColor${i};`,
              `uniform float uWearRoughness${i};`,
              `uniform float uWearWidth${i};`,
              `uniform float uWearAmount${i};`,
              ...(at === "facing" ? [`uniform vec3 uWearToward${i};`] : []),
            ]),
            "flat varying vec2 vWearList;",
            "varying vec3 vWearPoint;",
            "varying vec3 vWearNormal;",
            "float autoMovieWearCoverage( float share, float amount ) {",
            "\tif ( amount <= 0.0 || share <= 0.0 ) return 0.0;",
            "\tif ( share >= 1.0 ) return 1.0;",
            "\treturn smoothstep( 0.0, 1.0, amount == 1.0 ? share : 1.0 - ( 1.0 - share ) / amount );",
            "}",
            "float autoMovieWearBand( float d, float amount, float width ) {",
            "\tif ( amount <= 0.0 ) return 0.0;",
            "\treturn smoothstep( 0.0, 1.0, 1.0 - max( 0.0, d ) / amount / width );",
            "}",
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
          ].join("\n"),
        },
        {
          place: "alphamap_fragment",
          before: [
            "vec2 autoMovieWearEdge = autoMovieWearDistances();",
            ...layers.flatMap((layer, i: number): string[] => [
              `float autoMovieWear${i} = ${weight(layer, i)};`,
              `diffuseColor.rgb = mix( diffuseColor.rgb, uWearColor${i}, autoMovieWear${i} );`,
            ]),
          ].join("\n"),
        },
        {
          place: "metalnessmap_fragment",
          before: layers.map((_: unknown, i: number): string =>
            `roughnessFactor = mix( roughnessFactor, uWearRoughness${i}, autoMovieWear${i} );`,
          ).join("\n"),
        },
      ]);
    },
  });
  return { geometry: worn, texture };
}

/** The arguments of the noise that the engine's wear weight reads for a layer. */
function noiseOf(
  { noise = AutoMovieGeometryMaterial.wearNoise }: IAutoMovieMaterialWear.ILayer,
): string {
  return proceduralFractalGlsl(noise, (value: number): string =>
    value.toExponential(),
  );
}
