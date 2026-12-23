/**
 * Draw a cartoon's lines from the picture of depths and bodies.
 *
 * A line lies where a pair of pixels at opposite sides of this one, half a
 * line's width away, finds one of these:
 *
 * - a body against the empty background;
 * - two bodies at depths apart, but not two that meet flush, such as a sleeve and
 *   the skin that it lies on. The line belongs to the nearer one, and a flat body
 *   has none, so an eyeball is drawn by its lids alone;
 * - one body whose depth steps. The bend is the second difference, which a slanted
 *   plane leaves at zero, so a nose over a cheek draws a line and a wall seen along
 *   its face does not;
 * - one body that turns by more than about 70 degrees, such as at the edge of a box.
 *   The slopes are read beside the pixels, on either face alone. A body with
 *   averaged normals draws none, because its fine relief is no form;
 * - one body at both sides of a gap, whatever shows in it, such as closed lips.
 *
 * A mass has no such edge, because its rim is ragged. Its line lies where the
 * share of the mass around the pixel passes one half, and a hole deep inside it is
 * inked, so that the background does not glint through it.
 *
 * The width in pixels is the style's share of the picture, or its stroke on the
 * subject where that is narrower. A line under a pixel and a half keeps that width
 * and fades instead.
 *
 * @reference Nienhaus and Döllner 2003, Edge-Enhancement: An Algorithm for Real-Time Non-Photorealistic Rendering, Journal of WSCG 11(2) 346-353: edges at discontinuities of depth and id pictures; https://dspace5.zcu.cz/handle/11025/1689
 * @reference MToon 42b0316 (MIT), MToon/Resources/Shaders/MToonCore.cginc:88-101: a line of screen width that thins beyond a distance; https://github.com/Santarh/MToon
 */
export const CARTOON_LINE_SHADER: string = /* glsl */ `
precision highp float;
uniform highp sampler2D tBodies;
uniform vec2 uSize;
uniform vec2 uPixel; // metres a pixel spans: x + y * depth
uniform float uWidth; // pixels
uniform float uStroke; // metres
uniform vec3 uColor;
out vec4 fragColor;

vec2 read( const in vec2 offset ) {
  return texture( tBodies, ( gl_FragCoord.xy + offset ) / uSize ).rg;
}

void main() {
  vec2 centre = read( vec2( 0.0 ) );
  float depth = centre.g == 0.0 ? 1e9 : centre.r;
  for ( int k = 0; k < 8; k ++ ) {
    float a = float( k ) * 0.785398;
    vec2 near = read( 0.5 * uWidth * vec2( cos( a ), sin( a ) ) );
    if ( near.g != 0.0 ) depth = min( depth, near.r );
  }
  float pixel = uPixel.x + uPixel.y * depth;
  float stroke = min( uWidth, uStroke / pixel );
  float width = max( stroke, 1.5 );

  float line = 0.0;
  for ( int k = 0; k < 8; k ++ ) {
    float a = float( k ) * 0.392699;
    vec2 side = 0.5 * width * vec2( cos( a ), sin( a ) );
    vec2 p = read( side );
    vec2 q = read( - side );
    if ( p.g != q.g ) {
      float front = q.g == 0.0 || ( p.g != 0.0 && p.r < q.r ) ? p.g : q.g;
      if ( front < 0.0 || fract( front ) == 0.5 ) continue;
      // Hair lies on its body, so only a body well before it is apart from it.
      float near = min( p.g, q.g ) < 0.0 ? 3e-3 : 4e-4;
      line = p.g == 0.0 || q.g == 0.0
        ? 1.0
        : max( line, smoothstep( near, 2.0 * near, abs( p.r - q.r ) - 3.0 * pixel ) );
    } else if ( p.g > 0.0 && fract( p.g ) != 0.5 && centre.g >= 0.0 ) {
      float bend = centre.r - 0.5 * ( p.r + q.r );
      if ( centre.g == 0.0 ) line = 1.0;
      else if ( p.g != centre.g )
        line = max( line, smoothstep( 4e-4, 8e-4, bend - 0.5 * pixel ) );
      else {
        // A step bends by half its depth. A steep face magnifies its small folds,
        // so a bend must stand out from the depth crossed.
        line = max( line, smoothstep( 6e-4, 1e-3, abs( bend ) - 0.25 * abs( p.r - q.r ) - 1.25 * pixel ) );
        vec2 reach = 3.0 * normalize( side );
        vec2 a = read( side + reach );
        vec2 b = read( - side - reach );
        if ( fract( p.g ) == 0.0 && a.g == p.g && b.g == p.g ) {
          float turn = atan( a.r - p.r, 3.0 * pixel ) - atan( q.r - b.r, 3.0 * pixel );
          line = max( line, smoothstep( 1.1, 1.3, abs( turn ) ) );
        }
      }
    }
  }

  float mass = 0.0;
  float empty = 0.0;
  float ring = max( 2.0 * width, 5.0 );
  for ( int k = 0; k < 24; k ++ ) {
    float a = float( k ) * 2.399963;
    vec2 q = read( ring * sqrt( ( float( k ) + 0.5 ) / 24.0 ) * vec2( cos( a ), sin( a ) ) );
    if ( q.g < 0.0 ) mass += 1.0 / 24.0;
    else if ( q.g == 0.0 ) empty += 1.0 / 24.0;
  }
  // Across a straight rim the share changes by 0.64 over one ring. The mass
  // flows into the body that carries it, such as hair into a brow, without a line.
  float half_ = 0.32 * width / ring;
  if ( empty > 0.12 )
    line = max( line, 1.0 - smoothstep( half_, half_ + 0.06, abs( mass - 0.5 ) ) );
  if ( centre.g == 0.0 ) line = max( line, smoothstep( 0.6, 0.7, mass ) );

  line *= min( 1.0, stroke / 1.5 );
  fragColor = vec4( mix( vec3( 1.0 ), uColor, line ), 1.0 );
}
`;
