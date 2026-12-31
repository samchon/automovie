import type { IAutoMovieRenderStyleCartoon } from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/material/IAutoMovieRenderMaterialShaderPatch";
import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import type { IAutoMovieRenderCartoonForm } from "../../scene/mesh/IAutoMovieRenderCartoonForm";
import { editShader } from "../shader-program/editShader";
import { CARTOON_NORMAL } from "./CARTOON_NORMAL";
import { CARTOON_PAINT_GLSL } from "./CARTOON_PAINT_GLSL";
import { CARTOON_TONES } from "./CARTOON_TONES";
import type { ICartoonCells } from "./ICartoonCells";
import type { ICartoonIllustration } from "./ICartoonIllustration";
import { cartoonBandsGlsl } from "./cartoonBandsGlsl";
import { cartoonIllustrationGlsl } from "./cartoonIllustrationGlsl";
import { cartoonLightGlsl } from "./cartoonLightGlsl";
import { cartoonTuftGlsl } from "./cartoonTuftGlsl";
import { writeGlslFloat } from "./writeGlslFloat";

/**
 * Teach a lit material to draw its colour in steps of light.
 *
 * The material keeps its colour, pictures, cut-outs, skinning and every patch
 * that acts before the light. Its lit result is replaced, so the compiler drops
 * the physical lighting. Its picture is read as flat paint. The edge of a step is
 * as wide as a pixel, or a hundredth of the cosine near the camera, where a bare
 * pixel would show the triangles.
 *
 * @reference [three-vrm](https://github.com/pixiv/three-vrm): a turned-away side and a cast shadow share one shade colour under one share of light
 * @reference [three.js](https://github.com/mrdoob/three.js): the step softened by the screen derivative
 * @param form What the mesh stands for.
 * @param steps Steps of light.
 * @param smoothed Whether the geometry carries averaged normals.
 * @param cells Uniform values, updated by their owner.
 * @param revision Shader operations and stop count, without any uniform value.
 * @param noHighlight The material explicitly disabled the highlight.
 * @param noRim The material explicitly disabled the rim.
 * @param illustration The operations prepared for this material alone.
 * @param hatch Whether the mesh supplies coordinates for the requested hatch.
 * @param screen The full frame of a printed material, refreshed for each view.
 */
export function createCartoonPatch(
  form: Exclude<IAutoMovieRenderCartoonForm["form"], "omit">,
  steps: IAutoMovieRenderStyleCartoon["steps"],
  smoothed: boolean,
  cells: ICartoonCells,
  revision: string,
  noHighlight: boolean,
  noRim: boolean,
  illustration: ICartoonIllustration | undefined,
  hatch: boolean,
  screen: THREE.Vector4 | undefined,
): IAutoMovieRenderMaterialShaderPatch {
  const count: number = cells.automovieCartoonStops?.value.length ?? 0;
  const highlight: boolean = cells.automovieCartoonSpecular !== undefined;
  const shines: boolean = (form === "surface" ||
    form === "flat") &&
    !noHighlight;
  const rim: boolean = cells.automovieCartoonRim !== undefined;
  const paint: ReturnType<typeof cartoonIllustrationGlsl> | undefined =
    illustration === undefined
      ? undefined
      : cartoonIllustrationGlsl(illustration.uniforms, hatch);
  const normal: string = form === "mass" ? "vCartoonNormal" : "normal";
  const light: string =
    illustration?.uniforms.automovieMatcap !== undefined
      ? `vec3 cartoonNormal = normalize( ${normal} );`
      : [
          cartoonLightGlsl(normal, shines || rim),
          COLORS,
          count === 0 ? SHADES[form](steps) : cartoonBandsGlsl(count, form === "mass"),
          form !== "mass" ? "" : FIBRES,
          form !== "surface" || noRim ? "" : rim ? RIM : BACKLIGHT,
          shines ? highlightGlsl(highlight) : "",
        ].join("\n");
  return {
    key: "automovie-cartoon",
    revision,
    apply: (shader: IAutoMovieRenderMaterialShaderSource): void => {
      Object.assign(shader.uniforms, cells);
      if (illustration !== undefined)
        Object.assign(shader.uniforms, illustration.uniforms);
      if (screen !== undefined)
        shader.uniforms.automoviePrintFrame = { value: screen };
      if (hatch)
        shader.vertexShader = editShader(shader.vertexShader, [
          { place: "main", before: "varying vec2 vHatchUv;", after: "vHatchUv = uv;" },
        ]);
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
          before: (form === "mass" ? MASS_VARYINGS : "") +
            (count === 0 ? "" : `uniform vec4 automovieCartoonStops[ ${count} ];\n`) +
            DECLARATIONS + CARTOON_PAINT_GLSL + (paint?.declarations ?? ""),
        },
        form === "mass" || form === "ink"
          ? {
              place: "map_fragment",
              replace: cartoonTuftGlsl(form) + (form === "mass" ? MASS_COLOR : ""),
            }
          : { place: "mapSample", optional: true, ...(illustration?.detail === 0 ? {} : { replace: PAINT }) },
        {
          place: "opaque_fragment",
          before: paint === undefined ? light : light + "\n" + paint.paint,
        },
      ]);
    },
  };
}

const SOFT: typeof CARTOON_TONES.soft = CARTOON_TONES.soft;

/** A mass is shaded as the ellipsoid of its bounds, turned with its mesh. */
const MASS_VERTEX: string = `  vec3 cartoonPlace = ( position - automovieCartoonCentre ) / automovieCartoonHalf;
  vCartoonHeight = cartoonPlace.y;
  vCartoonNormal = normalMatrix * normalize( cartoonPlace / automovieCartoonHalf );`;

const MASS_UNIFORMS: string =
  "uniform vec3 automovieCartoonCentre;\nuniform vec3 automovieCartoonHalf;\n";

const MASS_VARYINGS: string =
  "varying vec3 vCartoonNormal;\nvarying float vCartoonHeight;\n";

const DECLARATIONS: string = `uniform vec3 automovieCartoonShadow;
uniform float automovieCartoonEdge;
uniform float automovieCartoonBright;
uniform float automovieCartoonCut;
uniform vec2 automovieCartoonSoftness;
uniform float automovieCartoonSpecular;
uniform vec4 automovieCartoonRim;
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
#endif
float cartoonStep( const in float cut, const in float value, const in float soft ) {
  float reach = max( 0.75 * fwidth( value ), soft );
  return cut - reach < cut + reach ? smoothstep( cut - reach, cut + reach, value ) : step( cut, value );
}
`;

/** The picture's own sample gives way to its paint, and keeps its cut-out. */
const PAINT: string = `
sampledDiffuseColor.rgb = cartoonPaint( vMapUv, automovieCartoonDetail * cartoonWidth() ).rgb;
diffuseColor *= sampledDiffuseColor;`;

/**
 * The one tone of a mass, and how much lighter or darker than its surroundings a
 * lock is. A lock is as wide as the detail kept, and its surroundings eight times
 * as wide.
 */
const MASS_COLOR: string = `
float cartoonLock = 0.0;
#ifdef USE_MAP
  {
    float cartoonOwn = cartoonLevel_( vMapUv, 2.0 * automovieCartoonDetail * cartoonWidth() );
    float cartoonNear = textureLod( map, vMapUv, cartoonOwn ).g;
    float cartoonRound = textureLod( map, vMapUv, cartoonOwn + 3.0 ).g;
    cartoonLock = clamp( cartoonNear / max( cartoonRound, 1e-4 ) - 1.0, -1.0, 1.0 );
    diffuseColor.rgb *= textureLod( map, vMapUv, 16.0 ).rgb;
  }
#endif
`;

/**
 * The lit colour and the shaded one, whose hue is the surface's own. The colour is
 * held to a share of the light, because a value handed from corner to corner runs
 * over at the rim of a triangle that is finer than a pixel.
 */
const COLORS: string = `
  diffuseColor.rgb = saturate( diffuseColor.rgb );
  vec3 cartoonLit = diffuseColor.rgb * cartoonLevel * RECIPROCAL_PI;
  float cartoonMost = max( max( diffuseColor.r, diffuseColor.g ), max( diffuseColor.b, 1e-4 ) );
  vec3 cartoonDark = cartoonLit * automovieCartoonShadow * mix( vec3( 1.0 ), diffuseColor.rgb / cartoonMost, ${writeGlslFloat(CARTOON_TONES.bounce)} );
  outgoingLight = totalEmissiveRadiance;`;

/**
 * Blinn's half vector is undefined for opposed directions. Use no highlight
 * there, behind the surface, in cast shadow or without a key. Evaluate the
 * derivatives outside the visibility test so neighbouring fragments contribute.
 * A material without a declared threshold takes its width and strength from
 * roughness. Both lobes use the same projection, visibility and pixel filter.
 *
 * @reference [Blinn 1977](https://www.microsoft.com/en-us/research/wp-content/uploads/1977/01/p192-blinn.pdf) normal and half-vector dot product.
 */
function highlightGlsl(declared: boolean): string {
  const angle: string = declared ? "automovieCartoonSpecular" : "cartoonSpot";
  const gloss: string = declared
    ? ""
    : ` * ${writeGlslFloat(CARTOON_TONES.shine)} * cartoonGloss`;
  return `
  ${declared ? "" : `#ifdef STANDARD
  float cartoonGloss = 1.0 - smoothstep( ${writeGlslFloat(CARTOON_TONES.gloss[0])}, ${writeGlslFloat(CARTOON_TONES.gloss[1])}, roughnessFactor );
  // A lobe of roughness r falls to half near the angle r squared.
  float cartoonSpot = cos( max( ${writeGlslFloat(CARTOON_TONES.spot)}, 1.2 * roughnessFactor * roughnessFactor ) );`}
  vec3 cartoonBisector = cartoonKey + cartoonView;
  float cartoonLength = length( cartoonBisector );
  float cartoonHalf = cartoonLength > 0.0 ? dot( cartoonNormal, cartoonBisector ) / cartoonLength : 0.0;
  ${declared ? "float " : ""}cartoonSpot = cartoonStep( ${angle}, cartoonHalf, automovieCartoonSoftness.y );
  float cartoonFront = max( fwidth( cartoonFacing ), 0.0 );
  if ( cartoonBest > 0.0 && cartoonFacing > 0.0 && cartoonLength > 0.0 ) {
    float facing = cartoonFront > 0.0 ? smoothstep( 0.0, cartoonFront, cartoonFacing ) : 1.0;
    outgoingLight = mix( outgoingLight, cartoonLevel * RECIPROCAL_PI, facing * cartoonOpen * cartoonSpot${gloss} );
  }
  ${declared ? "" : "#endif"}
  `;
}

/** @reference [MToon](https://github.com/pixiv/three-vrm/blob/dev/packages/three-vrm-materials-mtoon/src/shaders/mtoon.frag) power of one minus the view cosine. */
const RIM: string = `
  float cartoonSide = 1.0 - saturate( dot( cartoonNormal, cartoonView ) );
  outgoingLight += automovieCartoonRim.rgb * pow( cartoonSide, automovieCartoonRim.a );`;

const BACKLIGHT: string = `
  float cartoonSide = 1.0 - saturate( dot( cartoonNormal, normalize( vViewPosition ) ) );
  outgoingLight += ${writeGlslFloat(CARTOON_TONES.rim.light)} * cartoonLit * cartoonStep( ${writeGlslFloat(CARTOON_TONES.rim.from)}, cartoonSide, ${writeGlslFloat(SOFT.turn)} ) * cartoonStep( ${writeGlslFloat(CARTOON_TONES.rim.lamp)}, cartoonRim, ${writeGlslFloat(SOFT.lamp)} );`;

const SHADES: Readonly<
  Record<
    Exclude<IAutoMovieRenderCartoonForm["form"], "omit">,
    (steps: IAutoMovieRenderStyleCartoon["steps"]) => string
  >
> = {
  surface: (steps) => `
  float cartoonShare = min( cartoonStep( automovieCartoonEdge, cartoonFacing, automovieCartoonSoftness.x ), cartoonStep( 0.5, cartoonOpen, ${writeGlslFloat(SOFT.shadow)} ) );
  ${steps === 3
    ? `cartoonLit *= mix( ${writeGlslFloat(CARTOON_TONES.steps[0])}, ${writeGlslFloat(CARTOON_TONES.steps[1])}, min( cartoonShare, cartoonStep( automovieCartoonBright, cartoonFacing, automovieCartoonSoftness.x ) ) );`
    : ""}
  outgoingLight += mix( cartoonDark, cartoonLit, cartoonShare );`,
  mass: () => `
  float cartoonShare = cartoonStep( automovieCartoonEdge, cartoonFacing + ${writeGlslFloat(CARTOON_TONES.locks)} * cartoonLock, automovieCartoonSoftness.x );
  outgoingLight += mix( cartoonDark, cartoonLit, cartoonShare );`,
  flat: () => `
  outgoingLight += mix( cartoonDark, cartoonLit, ${writeGlslFloat(CARTOON_TONES.flat)} + ${writeGlslFloat(1 - CARTOON_TONES.flat)} * cartoonStep( 0.5, cartoonOpen, ${writeGlslFloat(SOFT.flat)} ) );`,
  ink: () => `
  outgoingLight += ${writeGlslFloat(CARTOON_TONES.ink)} * cartoonLit;`,
};

const FIBRES: string = `
  // Fibres, whose highlight is stretched, show a band of light around the mass
  // where its crown turns down, and a few hairs drawn between their locks.
  #ifdef USE_ANISOTROPY
  float cartoonBand = vCartoonHeight + ${writeGlslFloat(CARTOON_TONES.locks)} * cartoonLock;
  outgoingLight *= 1.0 + ${writeGlslFloat(CARTOON_TONES.band.light - 1)} * cartoonStep( ${writeGlslFloat(CARTOON_TONES.band.from)}, cartoonBand, ${writeGlslFloat(SOFT.edge)} ) * ( 1.0 - cartoonStep( ${writeGlslFloat(CARTOON_TONES.band.to)}, cartoonBand, ${writeGlslFloat(SOFT.edge)} ) ) * cartoonShare;
  outgoingLight *= mix( 1.0, ${writeGlslFloat(CARTOON_TONES.strand.tone)}, cartoonStep( ${writeGlslFloat(CARTOON_TONES.strand.depth)}, - cartoonLock, ${writeGlslFloat(SOFT.edge)} ) );
  #endif`;
