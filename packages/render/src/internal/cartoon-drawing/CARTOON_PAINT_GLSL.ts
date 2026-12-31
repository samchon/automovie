import { CARTOON_TONES } from "./CARTOON_TONES";
import { writeGlslFloat } from "./writeGlslFloat";

/**
 * Fragment functions that read a picture as flat paint.
 *
 * `cartoonPaint` is the Kuwahara filter: of the four squares that meet at the
 * place, the evenest one gives its mean. Marks narrower than a square vanish, such
 * as pores, grain and thin veins, unless they stand out strongly, as an iris does, and a soft border becomes a hard one, while the
 * border itself stays where it is. The squares lie in the picture along the screen,
 * so the size kept is that of the drawing and not of the picture.
 *
 * `cartoonWidth` is the width of the line at the fragment, pixels, and
 * `cartoonLevel_` the mip level whose texel spans the pixels given.
 *
 * @reference Kyprianidis, Kang and Döllner 2009, Image and Video Abstraction by Anisotropic Kuwahara Filtering, Computer Graphics Forum 28(7) 1955-1963: squares weighted by their evenness instead of one chosen; https://doi.org/10.1111/j.1467-8659.2009.01574.x
 */
export const CARTOON_PAINT_GLSL: string = /* glsl */ `
uniform vec4 automovieCartoonLine; // width in pixels, stroke in metres, metres a pixel spans: z + w * depth
uniform float automovieCartoonDetail; // widths of the line
float cartoonWidth() {
  float pixel = automovieCartoonLine.z + automovieCartoonLine.w * vViewPosition.z;
  return max( 1.5, min( automovieCartoonLine.x, automovieCartoonLine.y / pixel ) );
}
#ifdef USE_MAP
float cartoonLevel_( const in vec2 place, const in float pixels ) {
  vec2 size = vec2( textureSize( map, 0 ) );
  vec2 x = size * dFdx( place ), y = size * dFdy( place );
  return max( 0.0, log2( max( 1e-4, pixels * sqrt( max( dot( x, x ), dot( y, y ) ) ) ) ) );
}
vec4 cartoonPaint( const in vec2 place, const in float radius ) {
  vec2 x = 0.5 * radius * dFdx( place ), y = 0.5 * radius * dFdy( place );
  vec4 taps[ 25 ];
  for ( int j = 0; j < 5; j ++ )
    for ( int i = 0; i < 5; i ++ )
      taps[ 5 * j + i ] = textureGrad( map, place + float( i - 2 ) * x + float( j - 2 ) * y, x, y );
  vec4 sum = vec4( 0.0 );
  float weights = 0.0;
  for ( int q = 0; q < 4; q ++ ) {
    int first = ( q & 1 ) * 2 + ( q >> 1 ) * 10;
    vec4 mean = vec4( 0.0 );
    vec3 square = vec3( 0.0 );
    for ( int j = 0; j < 3; j ++ )
      for ( int i = 0; i < 3; i ++ ) {
        vec4 tap = taps[ first + 5 * j + i ];
        mean += tap / 9.0;
        square += tap.rgb * tap.rgb / 9.0;
      }
    vec3 spread = max( vec3( 0.0 ), square - mean.rgb * mean.rgb );
    // The spread is relative to the tone, so dark paint keeps its borders.
    float uneven = ( spread.r + spread.g + spread.b ) / max( 1e-4, dot( mean.rgb, mean.rgb ) );
    float weight = 1.0 / ( 1e-9 + uneven * uneven * uneven * uneven );
    sum += weight * mean;
    weights += weight;
  }
  vec4 paint = sum / weights;
  // A mark too small for the squares, but strong, is no grain.
  vec4 own = texture( map, place );
  vec3 apart = abs( own.rgb - paint.rgb ) / max( vec3( 1e-3 ), max( own.rgb, paint.rgb ) );
  return mix( paint, own, smoothstep( ${writeGlslFloat(CARTOON_TONES.marks[0])}, ${writeGlslFloat(CARTOON_TONES.marks[1])}, max( apart.r, max( apart.g, apart.b ) ) ) );
}
#endif
`;
