import { CARTOON_TUFTS } from "./CARTOON_TUFTS";
import { writeGlslFloat } from "./writeGlslFloat";

/**
 * Fragment code that keeps the tufts of a cut-out picture, solid throughout.
 *
 * The picture is read at the level whose texel is a tuft wide, and cut at the
 * share that its own material cuts it at. The levels of a cut-out picture hold
 * its coverage at that share, so the mass is as full as the picture is at any
 * distance. A material that cuts nothing keeps all of its picture.
 */
export function cartoonTuftGlsl(form: "mass" | "ink"): string {
  const { width, full, far }: (typeof CARTOON_TUFTS)[typeof form] = CARTOON_TUFTS[form];
  return `
#ifdef USE_MAP
  if ( textureLod( map, vMapUv, cartoonLevel_( vMapUv, ${writeGlslFloat(width)} * cartoonWidth() ) ).a < ${writeGlslFloat(full)} * automovieCartoonCut${far === 1 ? "" : ` * mix( 1.0, ${writeGlslFloat(far)}, smoothstep( 1.0, 4.0, cartoonLevel_( vMapUv, 1.0 ) ) )`} ) discard;
#endif`;
}
