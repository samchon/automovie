import type { IAutoMovieRenderStyleCartoon } from "@automovie/interface";

import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/material/IAutoMovieRenderMaterialShaderPatch";
import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import type { IAutoMovieRenderCartoonForm } from "../../scene/mesh/IAutoMovieRenderCartoonForm";
import { editShader } from "../shader-program/editShader";
import { CARTOON_NORMAL } from "./CARTOON_NORMAL";
import type { ICartoonCells } from "./ICartoonCells";
import { cartoonLightGlsl } from "./cartoonLightGlsl";
import { cartoonTuftGlsl } from "./cartoonTuftGlsl";

/**
 * Teach a lit material to draw its colour in steps of light.
 *
 * The material keeps its colour, pictures, cut-outs, skinning and every patch
 * that acts before the light. Its lit result is replaced, so the compiler drops
 * the physical lighting. The edge of a step is as wide as a pixel, or a hundredth
 * of the cosine near the camera, where a bare pixel would show the triangles.
 *
 * @reference three-vrm 52e0060 (MIT, Copyright (c) 2019-2026 pixiv Inc.), packages/three-vrm-materials-mtoon/src/shaders/mtoon.frag, getShading and getDiffuse: a turned-away side and a cast shadow share one shade colour under one share of light; https://github.com/pixiv/three-vrm
 * @reference three.js r187 (MIT), src/renderers/shaders/ShaderChunk/gradientmap_pars_fragment.glsl.js: the step softened by the screen derivative; https://github.com/mrdoob/three.js
 * @param form What the mesh stands for.
 * @param steps Steps of light.
 * @param smoothed Whether the geometry carries averaged normals.
 * @param cells Uniform values, updated by their owner.
 */
export function createCartoonPatch(
  form: Exclude<IAutoMovieRenderCartoonForm["form"], "omit">,
  steps: IAutoMovieRenderStyleCartoon["steps"],
  smoothed: boolean,
  cells: ICartoonCells,
): IAutoMovieRenderMaterialShaderPatch {
  return {
    key: "automovie-cartoon",
    revision: `${form} ${steps} ${smoothed}`,
    apply: (shader: IAutoMovieRenderMaterialShaderSource): void => {
      Object.assign(shader.uniforms, cells);
      if (form === "mass")
        shader.vertexShader = editShader(shader.vertexShader, [
          { place: "main", before: MASS_UNIFORMS + MASS_VARYINGS, after: MASS_VERTEX },
        ]);
      else if (smoothed)
        shader.vertexShader = editShader(shader.vertexShader, [
          { place: "main", before: `attribute vec3 ${CARTOON_NORMAL};` },
          {
            place: "beginnormal_vertex",
            replace: `vec3 objectNormal = ${CARTOON_NORMAL};\n#ifdef USE_TANGENT\n\tvec3 objectTangent = vec3( tangent.xyz );\n#endif`,
          },
        ]);
      shader.fragmentShader = editShader(shader.fragmentShader, [
        {
          place: "main",
          before: (form === "mass" ? MASS_VARYINGS : "") + DECLARATIONS,
        },
        ...(form === "mass" || form === "ink"
          ? [{
              place: "map_fragment" as const,
              replace: cartoonTuftGlsl(form) + (form === "mass" ? MASS_COLOR : ""),
            }]
          : []),
        {
          place: "opaque_fragment",
          before: [
            cartoonLightGlsl(form === "mass" ? "vCartoonNormal" : "normal"),
            COLORS,
            SHADES[form](steps),
          ].join("\n"),
        },
      ]);
    },
  };
}

/** A mass is shaded as the ellipsoid of its bounds, turned with its mesh. */
const MASS_VERTEX: string = `  vec3 cartoonPlace = ( position - automovieCartoonCentre ) / automovieCartoonHalf;
  vCartoonHeight = cartoonPlace.y;
  vCartoonNormal = normalMatrix * normalize( cartoonPlace / automovieCartoonHalf );`;

const MASS_UNIFORMS: string =
  "uniform vec3 automovieCartoonCentre;\nuniform vec3 automovieCartoonHalf;\n";

const MASS_VARYINGS: string =
  "varying vec3 vCartoonNormal;\nvarying float vCartoonHeight;\n";

const DECLARATIONS: string = `uniform vec3 automovieCartoonShadow;
float cartoonStep( const in float cut, const in float value, const in float soft ) {
  float reach = max( 0.75 * fwidth( value ), soft );
  return smoothstep( cut - reach, cut + reach, value );
}`;

/** The mean tone of the tuft, and a value about zero that sets tufts apart. */
const MASS_COLOR: string = `
float cartoonTuft = 0.0;
#ifdef USE_MAP
  vec3 cartoonTone = texture2D( map, vMapUv, 5.0 ).rgb;
  cartoonTuft = clamp( texture2D( map, vMapUv, 3.0 ).g / max( cartoonTone.g, 1e-4 ) - 1.0, -0.5, 0.5 );
  diffuseColor.rgb *= cartoonTone;
#endif
`;

/** The lit colour and the shaded one, whose hue is the surface's own. */
const COLORS: string = `
  vec3 cartoonLit = diffuseColor.rgb * cartoonLevel * RECIPROCAL_PI;
  float cartoonMost = max( max( diffuseColor.r, diffuseColor.g ), max( diffuseColor.b, 1e-4 ) );
  // A fifth of a second reflection of its own colour keeps a shadow from greying.
  vec3 cartoonDark = cartoonLit * automovieCartoonShadow * mix( vec3( 1.0 ), diffuseColor.rgb / cartoonMost, 0.2 );
  outgoingLight = totalEmissiveRadiance;`;

/** Cosine to the key at which a surface turns into its own shadow. */
const EDGE: string = "0.12";

/** Cosine to the key from which the third step begins, about 52 degrees. */
const BRIGHT: string = "0.62";

/** A smooth surface shows its key as one sharp spot, at least ten degrees wide. */
const HIGHLIGHT: string = `
  #ifdef STANDARD
  {
    float cartoonGloss = 1.0 - smoothstep( 0.3, 0.5, roughnessFactor );
    float cartoonSpot = cos( max( 0.17, 1.2 * roughnessFactor * roughnessFactor ) );
    float cartoonHalf = dot( normalize( normal ), normalize( cartoonKey + normalize( vViewPosition ) ) );
    outgoingLight = mix( outgoingLight, cartoonLevel * RECIPROCAL_PI, 0.95 * cartoonGloss * cartoonStep( cartoonSpot, cartoonHalf, 0.0015 ) );
  }
  #endif`;

const SHADES: Readonly<
  Record<
    Exclude<IAutoMovieRenderCartoonForm["form"], "omit">,
    (steps: IAutoMovieRenderStyleCartoon["steps"]) => string
  >
> = {
  surface: (steps) => `
  float cartoonShare = min( cartoonStep( ${EDGE}, cartoonFacing, 0.01 ), cartoonStep( 0.5, cartoonOpen, 0.06 ) );
  ${steps === 3
    ? `cartoonLit *= mix( 0.94, 1.08, min( cartoonShare, cartoonStep( ${BRIGHT}, cartoonFacing, 0.01 ) ) );`
    : ""}
  outgoingLight += mix( cartoonDark, cartoonLit, cartoonShare );
  float cartoonSide = 1.0 - saturate( dot( cartoonNormal, normalize( vViewPosition ) ) );
  outgoingLight += 0.15 * cartoonLit * cartoonStep( 0.8, cartoonSide, 0.02 ) * cartoonStep( 0.3, cartoonRim, 0.03 );
  ${HIGHLIGHT}`,
  mass: () => `
  float cartoonShare = cartoonStep( ${EDGE}, cartoonFacing + 0.5 * cartoonTuft, 0.02 );
  outgoingLight += mix( cartoonDark, cartoonLit, cartoonShare );
  // Fibres, whose highlight is stretched, show a band of light around the mass
  // where its crown turns down.
  float cartoonBand = vCartoonHeight + 0.35 * cartoonTuft;
  #ifdef USE_ANISOTROPY
  outgoingLight += 0.8 * cartoonLit * cartoonStep( 0.52, cartoonBand, 0.01 ) * ( 1.0 - cartoonStep( 0.6, cartoonBand, 0.01 ) ) * cartoonStep( 0.35, cartoonFacing, 0.05 );
  #endif`,
  flat: () => `
  outgoingLight += mix( cartoonDark, cartoonLit, 0.4 + 0.6 * cartoonStep( 0.5, cartoonOpen, 0.12 ) );
  ${HIGHLIGHT}`,
  ink: () => `
  outgoingLight += 0.5 * cartoonLit;`,
};
