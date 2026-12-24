import type { IAutoMovieRenderMaterialOverlayShape } from "../../scene/inspection/IAutoMovieRenderMaterialOverlayShape";
import { editShader } from "../shader-program/editShader";

/**
 * The fragment shader compositing each overlay's colour, roughness and slopes.
 */
export function materialOverlayFragment(
  fragmentShader: string,
  shapes: readonly IAutoMovieRenderMaterialOverlayShape[],
): string {
  /** Where an overlay's normal map is read, counted in its texels. */
  function texel(i: number): string {
    return `vOverlayNormalUv${i} * vec2( textureSize( overlayNormalMap${i}, 0 ) )`;
  }
  const declarations: string[] = [];
  const colours: string[] = [];
  const roughnesses: string[] = [];
  const normals: string[] = [];
  shapes.forEach(
    (shape: IAutoMovieRenderMaterialOverlayShape, i: number): void => {
      declarations.push(
        `uniform sampler2D overlayColorMap${i};`,
        `uniform float overlayStrength${i};`,
        `uniform vec3 overlayColorFactor${i};`,
        `varying vec2 vOverlayColorUv${i};`,
      );
      colours.push(
        `vec4 overlayColor${i} = texture2D( overlayColorMap${i}, vOverlayColorUv${i} );`,
        `overlayColor${i}.rgb *= overlayColorFactor${i};`,
        `float overlayCover${i} = overlayColor${i}.a * overlayStrength${i};`,
        shape.blend === "multiply"
          ? `diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * overlayColor${i}.rgb, overlayCover${i} );`
          : `diffuseColor.rgb = mix( diffuseColor.rgb, overlayColor${i}.rgb, overlayCover${i} );`,
      );
      if (shape.roughness) {
        declarations.push(`uniform float overlayRoughness${i};`);
        roughnesses.push(
          `roughnessFactor = mix( roughnessFactor, overlayRoughness${i}, overlayCover${i} );`,
        );
      }
      if (shape.normal) {
        declarations.push(
          `uniform sampler2D overlayNormalMap${i};`,
          `uniform float overlayNormalScale${i};`,
          `varying vec2 vOverlayNormalUv${i};`,
        );
        normals.push(
          `vec3 overlayN${i} = texture2D( overlayNormalMap${i}, vOverlayNormalUv${i} ).xyz * 2.0 - 1.0;`,
          "#ifdef USE_SLOPE_VARIANCE",
          shape.blend === "multiply"
            ? `slopeVariance += slopeVarianceOf( overlayN${i}, ${texel(i)} ) * pow2( overlayNormalScale${i} * overlayStrength${i} );`
            : `slopeVariance = mix( slopeVariance, slopeVarianceOf( overlayN${i}, ${texel(i)} ) * pow2( overlayNormalScale${i} ), overlayCover${i} );`,
          "#endif",
          ...(shape.blend === "multiply"
            ? [
                `overlayN${i}.xy *= overlayNormalScale${i} * overlayStrength${i};`,
                `mapN = normalize( vec3( mapN.xy + overlayN${i}.xy, mapN.z * overlayN${i}.z ) );`,
              ]
            : [
                // another tissue: its own surface replaces the material's
                `overlayN${i}.xy *= overlayNormalScale${i};`,
                `mapN = normalize( mix( mapN, normalize( overlayN${i} ), overlayCover${i} ) );`,
              ]),
        );
      }
    },
  );
  return editShader(fragmentShader, [
    { place: "common", after: declarations.join("\n") },
    { place: "color_fragment", after: colours.join("\n") },
    { place: "roughnessmap_fragment", after: roughnesses.join("\n") },
    { place: "tangentNormal", before: normals.join("\n") },
  ]);
}
