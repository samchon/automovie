import { CARTOON_TUFTS } from "./CARTOON_TUFTS";

/**
 * Fragment code that keeps the tufts of a cut-out picture, solid throughout.
 *
 * A mark seen from far away, whose tufts are finer than a pixel, is cut at a lower
 * share, down to a third, because the share is then spread over the bare gaps.
 */
export function cartoonTuftGlsl(form: "mass" | "ink"): string {
  const { bias, cut }: (typeof CARTOON_TUFTS)[typeof form] = CARTOON_TUFTS[form];
  return `
#ifdef USE_MAP
  {
    vec2 cartoonTexel = vec2( textureSize( map, 0 ) );
    float cartoonFar = 0.5 * log2( max( dot( dFdx( vMapUv ) * cartoonTexel, dFdx( vMapUv ) * cartoonTexel ), dot( dFdy( vMapUv ) * cartoonTexel, dFdy( vMapUv ) * cartoonTexel ) ) );
    if ( texture2D( map, vMapUv, ${bias} ).a < ${cut}${form === "ink" ? " * mix( 1.0, 0.33, smoothstep( 1.0, 4.0, cartoonFar ) )" : ""} ) discard;
  }
#endif`;
}
