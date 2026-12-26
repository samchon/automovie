import { CARTOON_TONES } from "./CARTOON_TONES";
import { writeGlslFloat } from "./writeGlslFloat";

/**
 * Apply the ordered ramp once per fragment. A single cast-shadow mask covers
 * every tone, so overlapping transitions cannot brighten a fully blocked pixel.
 * With no key there is only fill, without a fictitious direction of light.
 *
 * @reference [MToon](https://github.com/pixiv/three-vrm/blob/dev/packages/three-vrm-materials-mtoon/src/shaders/mtoon.frag) combined light and shadow ramp.
 * @reference [Three.js gradient map](https://github.com/mrdoob/three.js/blob/dev/src/renderers/shaders/ShaderChunk/gradientmap_pars_fragment.glsl.js) screen derivative filtering.
 */
export function cartoonBandsGlsl(count: number, mass: boolean): string {
  return `
  float cartoonCosine = cartoonFacing${mass ? ` + ${writeGlslFloat(CARTOON_TONES.locks)} * cartoonLock` : ""};
  float cartoonVisible = cartoonStep( 0.5, cartoonOpen, ${writeGlslFloat(CARTOON_TONES.soft.shadow)} );
  vec3 cartoonPainted = cartoonDark;
  float cartoonShare = 0.0;
  for ( int band = 0; band < ${count}; ++band ) {
    vec4 tone = automovieCartoonStops[ band ];
    float weight = cartoonStep( tone.a, cartoonCosine, automovieCartoonSoftness.x );
    cartoonPainted = mix( cartoonPainted, cartoonLit * tone.rgb, weight );
    if ( band == 0 ) cartoonShare = weight * cartoonVisible;
  }
  outgoingLight += cartoonBest > 0.0 ? mix( cartoonDark, cartoonPainted, cartoonVisible ) : cartoonLit;`;
}
