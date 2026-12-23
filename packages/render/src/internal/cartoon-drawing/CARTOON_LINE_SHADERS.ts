import { CARTOON_LINE_RULES as RULES } from "./CARTOON_LINE_RULES";
import { writeGlslFloat } from "./writeGlslFloat";

/** Read the picture of bodies and the width of the line on a subject. */
const COMMON: string = /* glsl */ `
precision highp float;
uniform highp sampler2D tBodies;
uniform sampler2D tMarks;
uniform vec2 uPixel; // metres a pixel spans: x + y * depth
uniform float uWidth; // pixels
uniform float uStroke; // metres
uniform float uStep; // widths of the line
uniform float uCrease; // radians
uniform vec3 uColor;
out vec4 fragColor;

ivec2 AT;
vec2 body( const in ivec2 offset ) {
  return texelFetch( tBodies, clamp( AT + offset, ivec2( 0 ), textureSize( tBodies, 0 ) - 1 ), 0 ).rg;
}
vec4 mark( const in ivec2 offset ) {
  return texelFetch( tMarks, clamp( AT + offset, ivec2( 0 ), textureSize( tMarks, 0 ) - 1 ), 0 );
}
float pixelAt( const in float depth ) { return uPixel.x + uPixel.y * depth; }
float strokeAt( const in float depth ) { return min( uWidth, uStroke / pixelAt( depth ) ); }
float sigmaOf( const in float width ) { return max( 0.5 * width, 1.2 ); } // a narrower bell shows the pixels
/** Depth of the nearest body that a line over this pixel can belong to. */
float depthNear() {
  vec2 centre = body( ivec2( 0 ) );
  float depth = centre.g == 0.0 ? 1e9 : centre.r;
  for ( int k = 0; k < 8; k ++ ) {
    float a = float( k ) * 0.785398;
    vec2 near = body( ivec2( round( 0.5 * uWidth * vec2( cos( a ), sin( a ) ) ) ) );
    if ( near.g != 0.0 ) depth = min( depth, near.r );
  }
  return depth;
}
float widthAt( const in float depth ) { return max( strokeAt( depth ), ${writeGlslFloat(RULES.finest)} ); }
float widthNear() { return widthAt( depthNear() ); }
/** A mark weighs the length of line in its pixel, from 1 to the root of 2, over 2. */
const float MARK = 2.0;
`;

/**
 * The four programs that draw a cartoon's lines from the picture of depths and
 * bodies, one after another.
 *
 * `edges` finds the pixels from which a line starts and how strongly: red is the
 * strength, one half at the threshold, green and blue the doubled angle of the
 * line's direction, alpha one where nothing can weaken it. A pixel carries an
 * edge toward one of its eight neighbours in these cases:
 *
 * - its body lies before the empty background;
 * - its body lies before another by a share of the style's step. Two bodies that
 *   meet flush, such as a sleeve and the skin under it, have none. The line belongs to the
 *   nearer one, and a flat body has none, so an eyeball is drawn by its lids alone;
 * - its body's depth steps. The step is what the depth changes by beyond the
 *   mean slope beside it, so a slanted plane has none and a gentle bend hardly any,
 *   but a nose over a cheek has one;
 * - its body turns by more than the style's angle, such as at the edge of a box. A
 *   body with averaged normals has none, because its fine relief is no form;
 * - it shows through a gap no wider than a line in one body, such as closed lips.
 *
 * `hold` keeps the strongest start across the line, because a step far away falls
 * over several pixels. It averages the strength along the line, so that a line whose step is now
 * over and now under the threshold neither breaks nor flickers, a line that fades
 * out tapers, and a scribble shorter than the averaging vanishes. It then closes short gaps.
 *
 * `spread` and `stroke` sum the kept pixels under a bell, first along rows and then
 * across them, and read the distance to the line from the sum. The line is as wide
 * everywhere, and its pixels do not show as steps. A mass has no such edge, because its rim is ragged. Its line lies
 * where the share of the mass around the pixel passes one half, and a hole deep
 * inside it is inked, so that what lies far behind does not glint through it.
 *
 * The width in pixels is the style's share of the picture, or its stroke on the
 * subject where that is narrower.
 *
 * @reference Nienhaus and Döllner 2003, Edge-Enhancement: An Algorithm for Real-Time Non-Photorealistic Rendering, Journal of WSCG 11(2) 346-353: edges at discontinuities of depth and id pictures; https://dspace5.zcu.cz/handle/11025/1689
 * @reference Kang, Lee and Chui 2007, Coherent Line Drawing, NPAR 43-50: edge strength gathered along the direction of the line before the threshold; https://doi.org/10.1145/1274871.1274878
 * @reference MToon 42b0316 (MIT), MToon/Resources/Shaders/MToonCore.cginc:88-101: a line of screen width that thins beyond a distance; https://github.com/Santarh/MToon
 */
export const CARTOON_LINE_SHADERS: Readonly<
  Record<"edges" | "hold" | "spread" | "stroke", string>
> = {
  edges: /* glsl */ `${COMMON}
/** Whether the pixel lies in a gap of one nearer body, at most a line wide along the way. */
bool gap( const in ivec2 way, const in vec2 c, const in float width, const in float lap ) {
  int most = int( max( 1.0, floor( width ) ) );
  for ( int p = 1; p <= most; p ++ ) {
    vec2 a = body( - p * way );
    if ( a.g == c.g ) continue;
    if ( a.g <= 0.0 || fract( a.g ) == 0.5 || ( c.g != 0.0 && c.r - a.r <= lap ) ) return false;
    for ( int q = 1; q <= most + 1 - p; q ++ ) {
      vec2 b = body( q * way );
      if ( b.g != c.g ) return b.g == a.g && ( c.g == 0.0 || c.r - b.r > lap );
    }
    return false;
  }
  return false;
}

void main() {
  AT = ivec2( gl_FragCoord.xy );
  vec2 c = body( ivec2( 0 ) );
  float pixel = pixelAt( c.r );
  float limit = uStep * uWidth * pixel;
  float lap = ${writeGlslFloat(RULES.lap)} * limit;
  bool flat_ = fract( c.g ) == 0.5;
  bool plain = fract( c.g ) == 0.0;
  float best = 0.0, hard = 0.0;
  vec2 across = vec2( 0.0 ); // the doubled angle from the pixel to its neighbour
  for ( int k = 0; k < 8; k ++ ) {
    ivec2 o = k < 4
      ? ( k == 0 ? ivec2( 1, 0 ) : k == 1 ? ivec2( 0, 1 ) : k == 2 ? ivec2( 1, 1 ) : ivec2( 1, - 1 ) )
      : ( k == 4 ? ivec2( - 1, 0 ) : k == 5 ? ivec2( 0, - 1 ) : k == 6 ? ivec2( - 1, - 1 ) : ivec2( - 1, 1 ) );
    vec2 n = body( o ), a = body( - o ), b = body( 2 * o );
    float reach = length( vec2( o ) );
    float strength = 0.0;
    if ( c.g > 0.0 && ! flat_ && n.g == 0.0 ) {
      strength = 2.0;
      if ( o.x == 0 || o.y == 0 ) hard = 1.0;
    } else if ( c.g > 0.0 && ! flat_ && n.g != c.g && c.r < n.r ) {
      // A gap of one pixel in the body is a line of its own.
      if ( b.g != c.g )
        strength = ( n.r - c.r - ( b.g == n.g ? abs( b.r - n.r ) : 0.0 ) ) / lap;
    } else if ( c.g > 0.0 && ! flat_ && n.g == c.g ) {
      float before = a.g == c.g ? c.r - a.r : 0.0;
      float after = b.g == c.g ? b.r - n.r : before;
      if ( a.g != c.g ) before = after;
      if ( n.r > c.r ) strength = ( n.r - c.r - max( 0.0, 0.5 * ( before + after ) ) ) / limit;
      // A step whose own side is seen falls over two pixels.
      if ( b.g == c.g && b.r > c.r && b.r - n.r < 0.75 * ( b.r - c.r ) ) {
        vec2 d = body( 3 * o );
        float beyond = d.g == c.g ? d.r - b.r : before;
        strength = max( strength, ( b.r - c.r - max( 0.0, before + beyond ) ) / limit );
      }
      if ( plain && k < 4 && a.g == c.g && b.g == c.g )
        strength = max( strength, abs( atan( after, reach * pixel ) - atan( before, reach * pixel ) ) / uCrease );
    }
    if ( k < 4 && c.g >= 0.0 && gap( o, c, widthAt( c.g == 0.0 ? depthNear() : c.r ) / reach, lap ) ) strength = 2.0;
    if ( strength > 0.0 ) {
      strength = min( strength, 2.0 );
      vec2 u = vec2( o ) / reach;
      across += strength * strength * vec2( u.x * u.x - u.y * u.y, 2.0 * u.x * u.y );
      if ( o.x == 0 || o.y == 0 ) best = max( best, strength );
    }
  }
  vec2 along = dot( across, across ) > 0.0 ? - normalize( across ) : vec2( 0.0 );
  fragColor = vec4( 0.5 * best, 0.5 + 0.5 * along, hard );
}
`,

  hold: /* glsl */ `${COMMON}
vec2 tangent( const in vec2 doubled ) {
  float angle = 0.5 * atan( doubled.y, doubled.x );
  return vec2( cos( angle ), sin( angle ) );
}

/** The direction of the lines around a place, or zero without one. */
vec2 around() {
  vec2 sum = vec2( 0.0 );
  for ( int y = - 2; y <= 2; y ++ )
    for ( int x = - 2; x <= 2; x ++ ) {
      vec4 one = mark( ivec2( x, y ) );
      sum += one.r * ( 2.0 * one.gb - 1.0 );
    }
  return dot( sum, sum ) > 1e-4 ? tangent( sum ) : vec2( 0.0 );
}

/** Mean strength from here on, following the line; a step beside it still counts. */
float follow( const in vec2 start, const in float width ) {
  vec2 way = start, place = vec2( 0.0 );
  float sum = 0.0;
  float pace = max( 1.0, ${writeGlslFloat(RULES.hold)} * width / 12.0 );
  for ( int k = 0; k < 12; k ++ ) {
    place += pace * way;
    vec4 found = vec4( 0.0 );
    vec2 spot = place;
    vec2 side = vec2( - way.y, way.x );
    for ( int s = - 1; s <= 1; s ++ ) {
      vec2 at = round( place + float( s ) * side );
      vec4 one = mark( ivec2( at ) );
      if ( one.r > found.r ) {
        found = one;
        spot = at;
      }
    }
    if ( found.r > 0.0 ) {
      vec2 next = tangent( 2.0 * found.gb - 1.0 );
      // A start that runs across the way belongs to a scribble.
      float with_ = dot( next, way );
      sum += found.r * with_ * with_;
      if ( dot( next, way ) < 0.0 ) next = - next;
      way = normalize( 2.0 * way + next );
      // The walk returns to the line, half of the way so that it stays even.
      place = mix( place, spot, 0.5 );
    }
  }
  return sum / 12.0;
}

float reaches( const in vec2 way, const in float width ) {
  for ( float k = 1.0; k <= ceil( ${writeGlslFloat(RULES.bridge)} * width ); k ++ )
    if ( mark( ivec2( round( k * way ) ) ).r >= 0.25 ) return 1.0;
  return 0.0;
}

/** Whether a stronger start lies across the line, so that one line has one row of starts. */
bool weaker( const in vec4 own, const in vec2 way, const in float width ) {
  if ( own.r == 0.0 ) return false;
  vec2 across = vec2( - way.y, way.x );
  for ( float k = - ceil( width ); k <= ceil( width ); k ++ ) {
    ivec2 at = ivec2( round( k * across ) );
    if ( at == ivec2( 0 ) ) continue;
    vec4 one = mark( at );
    if ( one.a < own.a ) continue;
    if ( one.a > own.a || one.r > own.r || ( one.r == own.r && k < 0.0 ) ) return true;
  }
  return false;
}

void main() {
  AT = ivec2( gl_FragCoord.xy );
  vec4 own = mark( ivec2( 0 ) );
  float keep = own.a;
  float width = widthAt( body( ivec2( 0 ) ).r );
  vec2 way = around();
  bool less = weaker( own, way, width );
  if ( less ) keep = 0.0;
  else if ( keep == 0.0 && way != vec2( 0.0 ) ) {
    if ( own.r > 0.0 )
      keep = smoothstep( ${writeGlslFloat(RULES.held[0])}, ${writeGlslFloat(RULES.held[1])}, 0.5 * ( follow( way, width ) + follow( - way, width ) ) );
    // Two ends of one line face each other across the pixel.
    else if ( mark( ivec2( round( vec2( - way.y, way.x ) ) ) ).r == 0.0
      && mark( ivec2( round( vec2( way.y, - way.x ) ) ) ).r == 0.0 )
      keep = reaches( way, width ) * reaches( - way, width );
  }
  float slant = max( abs( way.x ), abs( way.y ) );
  fragColor = vec4( keep / ( MARK * ( slant == 0.0 ? 1.0 : slant ) ) );
}
`,

  spread: /* glsl */ `${COMMON}
void main() {
  AT = ivec2( gl_FragCoord.xy );
  float sigma = sigmaOf( widthNear() );
  int reach = int( ceil( 2.5 * sigma ) );
  float sum = 0.0;
  for ( int x = - reach; x <= reach; x ++ )
    sum += mark( ivec2( x, 0 ) ).r * exp( - 0.5 * float( x * x ) / ( sigma * sigma ) );
  // A row of marks fills the bell, so the sum fits the picture.
  fragColor = vec4( sum / ( 2.5066 * sigma ) );
}
`,

  stroke: /* glsl */ `${COMMON}
void main() {
  AT = ivec2( gl_FragCoord.xy );
  vec2 centre = body( ivec2( 0 ) );
  float width = widthNear();
  float sigma = sigmaOf( width );
  int reach = int( ceil( 2.5 * sigma ) );
  float sum = 0.0;
  for ( int y = - reach; y <= reach; y ++ )
    sum += mark( ivec2( 0, y ) ).r * exp( - 0.5 * float( y * y ) / ( sigma * sigma ) );
  // A straight line of marks sums to one on itself and falls as the bell beside it.
  float distance_ = sigma * sqrt( max( 0.0, - 2.0 * log( max( 1e-6, MARK * sum ) ) ) );
  float line = 1.0 - smoothstep( 0.5 * width - 0.5, 0.5 * width + 0.5, distance_ );

  float mass = 0.0;
  float empty = 0.0;
  float before = 0.0; // depth of the mass around
  float ring = max( ${writeGlslFloat(RULES.rim)} * width, 5.0 ); // under five pixels the disc has too few to count
  for ( int k = 0; k < 24; k ++ ) {
    float a = float( k ) * 2.399963;
    vec2 q = body( ivec2( round( ring * sqrt( ( float( k ) + 0.5 ) / 24.0 ) * vec2( cos( a ), sin( a ) ) ) ) );
    if ( q.g < 0.0 ) {
      mass += 1.0 / 24.0;
      before += q.r / 24.0;
    } else if ( q.g == 0.0 ) empty += 1.0 / 24.0;
  }
  // Across a straight rim the share changes by 2 / pi over one radius.
  float half_ = 0.3183 * width / ring;
  if ( empty > ${writeGlslFloat(RULES.open)} )
    line = max( line, 1.0 - smoothstep( half_, half_ + 0.06, abs( mass - 0.5 ) ) );
  // What shows through a hole deeper than the disc is wide is out of the light.
  if ( centre.g == 0.0 || ( centre.g > 0.0 && centre.r * mass - before > 2.0 * ring * pixelAt( centre.r ) * mass ) )
    line = max( line, smoothstep( ${writeGlslFloat(RULES.hole - 0.05)}, ${writeGlslFloat(RULES.hole + 0.05)}, mass ) );

  line *= min( 1.0, strokeAt( depthNear() ) / ${writeGlslFloat(RULES.finest)} );
  fragColor = vec4( mix( vec3( 1.0 ), uColor, line ), 1.0 );
}
`,
};
