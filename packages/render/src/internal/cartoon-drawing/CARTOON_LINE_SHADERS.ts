import { CARTOON_LINE_RULES } from "./CARTOON_LINE_RULES";
import { writeGlslFloat } from "./writeGlslFloat";

/** Read the picture of bodies and the width of the line on a subject. */
const COMMON: string = /* glsl */ `
precision highp float;
uniform highp sampler2D tBodies;
uniform highp sampler2D tMarks;
uniform vec4 uBounds;
#ifdef MATERIAL_INK
uniform highp sampler2D tInk;
uniform float uWidest;
#endif
uniform vec2 uPixel; // metres a pixel spans: x + y * depth
uniform float uWidth; // pixels
uniform float uStroke; // metres
uniform float uStep; // widths of the line
uniform float uCrease; // radians
uniform vec3 uColor;
out vec4 fragColor;

ivec2 AT;
ivec2 address( const in ivec2 offset ) {
  return clamp( AT + offset, ivec2( uBounds.xy ), ivec2( uBounds.zw ) );
}
#ifdef MATERIAL_INK
// A negative slot denotes a mass. The palette keeps the physical id separate.
vec4 lookupInk( const in float slot, const in int field ) {
  int index = 2 * ( int( abs( slot ) ) - 1 ) + field;
  int size = textureSize( tInk, 0 ).x;
  return texelFetch( tInk, ivec2( index % size, index / size ), 0 );
}
#endif
vec4 rules( const in float slot ) {
  vec4 value = vec4( slot, 1.0, 1.0, 1.0 );
  #ifdef MATERIAL_INK
    if ( slot != 0.0 ) value = lookupInk( slot, 0 );
  #endif
  return value;
}
vec4 ink( const in float slot ) {
  vec4 value = vec4( uColor, uWidth );
  #ifdef MATERIAL_INK
    if ( slot != 0.0 ) value = lookupInk( slot, 1 );
  #endif
  return value;
}
vec2 body( const in ivec2 offset ) {
  return texelFetch( tBodies, address( offset ), 0 ).rg;
}
/** Depth, body and the facet's slope to the right and up. */
vec4 facet( const in ivec2 offset ) {
  vec4 f = texelFetch( tBodies, address( offset ), 0 );
  f.g = rules( f.g ).r;
  return f;
}
vec4 sampleMark( const in ivec2 offset ) {
  return texelFetch( tMarks, address( offset ), 0 );
}
vec4 mark( const in ivec2 offset ) {
  vec4 found = sampleMark( offset );
  #ifdef MATERIAL_INK
    found.a = found.a > 0.0 ? 1.0 : 0.0;
  #endif
  return found;
}
float pixelAt( const in float depth ) { return uPixel.x + uPixel.y * depth; }
float strokeAt( const in float depth ) { return min( uWidth, uStroke / pixelAt( depth ) ); }
float sigmaOf( const in float width ) { return max( 0.5 * width, ${writeGlslFloat(CARTOON_LINE_RULES.sigma)} ); }
int filterReach( const in float sigma ) { return int( ceil( ${writeGlslFloat(CARTOON_LINE_RULES.span)} * sigma ) ); }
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
float widthAt( const in float depth ) { return max( strokeAt( depth ), ${writeGlslFloat(CARTOON_LINE_RULES.finest)} ); }
float widthNear() { return widthAt( depthNear() ); }
/** A mark weighs the length of line in its pixel, from 1 to the root of 2, over 2. */
const float MARK = 2.0;
#ifdef MATERIAL_INK
/**
 * Sum coverage with each mark's own projected width. Carry one discrete ink,
 * the strongest contribution, breaking ties by depth then slot.
 */
vec4 gather( const in ivec2 axis ) {
  vec2 centre = body( ivec2( 0 ) );
  float id = rules( centre.g ).r;
  float sum = 0.0, best = 0.0;
  vec3 source = vec3( 0.0 );
  int reach = filterReach( sigmaOf( uWidest ) );
  for ( int k = - reach; k <= reach; k ++ ) {
    vec4 one = sampleMark( k * axis );
    if ( one.r == 0.0 ) continue;
    if ( centre.g != 0.0 && centre.r < one.a && id != rules( one.g ).r ) continue;
    float sigma = sigmaOf( one.b );
    float weight = one.r * exp( - 0.5 * float( k * k ) / ( sigma * sigma ) );
    if ( axis.x != 0 ) weight /= 2.5066 * sigma;
    sum += weight;
    if ( weight > best || ( weight == best && ( one.a < source.z ||
         ( one.a == source.z && one.g < source.x ) ) ) ) {
      best = weight;
      source = one.gba;
    }
  }
  return vec4( sum, source );
}
#endif
`;

/**
 * The four programs that draw a cartoon's lines from the picture of depths and
 * bodies, one after another.
 *
 * `edges` finds the pixels from which a line starts and how strongly: red is
 * the strength, one half at the threshold, green and blue the doubled angle of
 * the line's direction, alpha one where nothing can weaken it. A pixel carries
 * an edge toward one of its eight neighbours in these cases:
 *
 * - its body lies before the empty background;
 * - its body lies before another by a share of the style's step. Two bodies
 *   that meet flush, such as a sleeve and the skin under it, have none. The
 *   line belongs to the nearer one, and a flat body has none, so an eyeball is
 *   drawn by its lids alone;
 * - its body's depth steps. The step is what the depth changes by beyond what
 *   the surfaces on both sides fall by. Each pixel carries the slope of its own
 *   facet, so a surface that curves away to its outline has none, however steep
 *   it gets, but a nose over a cheek and a hem have one;
 * - its body turns by more than the style's angle, such as at the edge of a
 *   box. A body with averaged normals has none, because its fine relief is no
 *   form;
 * - it shows through a gap no wider than a line in one body, such as closed
 *   lips.
 *
 * `hold` keeps the strongest start across the line, because a step far away
 * falls over several pixels. It averages the strength along the line, so that a
 * line whose step is now over and now under the threshold neither breaks nor
 * flickers, a line that fades out tapers, and a line too short for the
 * averaging vanishes, such as a small fold. It then closes short gaps.
 *
 * `spread` and `stroke` sum the kept pixels under a bell, first along rows and
 * then across them, and read the distance to the line from the sum. The line is
 * as wide everywhere, and its pixels do not show as steps. A mass has no such
 * edge, because its rim is ragged. Its line lies where the share of the mass
 * around the pixel passes one half. A hole too small to be drawn is inked, so
 * that what lies far behind does not glint through it.
 *
 * The width in pixels is the style's share of the picture, or its stroke on the
 * subject where that is narrower.
 *
 * @reference Nienhaus and Döllner 2003, Edge-Enhancement: An Algorithm for Real-Time Non-Photorealistic Rendering, Journal of WSCG 11(2) 346-353: edges at discontinuities of depth and id pictures; https://dspace5.zcu.cz/handle/11025/1689
 * @reference Kang, Lee and Chui 2007, Coherent Line Drawing, NPAR 43-50: edge strength gathered along the direction of the line before the threshold; https://doi.org/10.1145/1274871.1274878
 * @reference [MToon](https://github.com/Santarh/MToon): a line of screen width that thins beyond a distance
 */
export const CARTOON_LINE_SHADERS: Readonly<
  Record<"edges" | "hold" | "spread" | "stroke", string>
> = {
  edges: /* glsl */ `${COMMON}
const float SURE = ${writeGlslFloat(CARTOON_LINE_RULES.sure)};
/** The nearer lip of a gap in one body. On a tie keep the first side. */
float gap( const in ivec2 way, const in vec2 c, const in float width, const in float lap ) {
  int most = int( max( 1.0, floor( width ) ) );
  for ( int p = 1; p <= most; p ++ ) {
    vec2 a = body( - p * way );
    float id = rules( a.g ).r;
    if ( id == c.g ) continue;
    if ( id <= 0.0 || fract( id ) == 0.5 || ( c.g != 0.0 && c.r - a.r <= lap ) ) return 0.0;
    for ( int q = 1; q <= most + 1 - p; q ++ ) {
      vec2 b = body( q * way );
      float other = rules( b.g ).r;
      if ( other == c.g ) continue;
      if ( other != id || ( c.g != 0.0 && c.r - b.r <= lap ) ) return 0.0;
      float edge = a.r <= b.r ? a.g : b.g;
      return ( c.g == 0.0 ? rules( edge ).g : rules( edge ).b ) > 0.0 ? edge : 0.0;
    }
    return 0.0;
  }
  return 0.0;
}

/**
 * How strongly the depth steps from the pixel to its neighbour. The narrow side of a
 * thin layer may lie on a pixel or two of the step, so the surfaces are read up to three
 * pixels apart. What the steeper of the two falls by on the way is form and no
 * step. Only the pair with the largest fall starts the line, so a step has one row of starts.
 */
float jump( const in vec4 c, const in vec4 n, const in ivec2 o, const in float limit, const in float lap ) {
  float most = n.r - c.r;
  if ( most <= 0.0 ) return 0.0;
  vec4 row[ 6 ] = vec4[ 6 ]( facet( - 2 * o ), facet( - o ), c, n, facet( 2 * o ), facet( 3 * o ) );
  // A gap of one pixel in the body is a line of its own.
  if ( n.g != c.g && row[ 4 ].g == c.g ) return 0.0;
  float strength = 0.0;
  for ( int p = 2; p >= 0; p -- ) {
    vec4 near = row[ p ];
    if ( near.g != c.g || ( p < 2 && row[ p + 1 ].r - near.r >= most ) ) break;
    for ( int q = 3; q <= p + 3; q ++ ) {
      vec4 far = row[ q ], last = row[ q - 1 ];
      if ( far.g == 0.0 || ( far.g != last.g && last.g != c.g ) || ( q > 3 && far.r - last.r > most ) ) break;
      vec2 way = vec2( ( q - p ) * o );
      float depth = far.r - near.r - max( 0.0, max( dot( near.ba, way ), dot( far.ba, way ) ) );
      strength = max( strength, far.g == c.g ? min( depth / limit, SURE ) : depth / lap );
    }
  }
  return strength;
}

float turn( const in vec4 one, const in vec4 other, const in float pixel ) {
  return acos( clamp( dot( normalize( vec3( one.ba, pixel ) ), normalize( vec3( other.ba, pixel ) ) ), - 1.0, 1.0 ) );
}

/**
 * How sharp the edge between two faces is that both go on beside it. The side of a
 * thin layer is no face. The same face keeps the line all along its edge. The angle does not
 * change along an edge, so the strength grows fast around the threshold.
 */
float crease( const in vec4 c, const in vec4 n, const in ivec2 o, const in float pixel ) {
  vec4 a = facet( - o ), b = facet( 2 * o );
  if ( a.g != c.g || b.g != c.g || dot( c.ba - n.ba, vec2( 1.0, 0.618 ) ) < 0.0 ) return 0.0;
  float share = ( turn( c, n, pixel ) - max( turn( a, c, pixel ), turn( n, b, pixel ) ) ) / uCrease;
  return max( 0.0, 1.0 + ${writeGlslFloat(CARTOON_LINE_RULES.growth)} * ( share - 1.0 ) );
}

void main() {
  AT = ivec2( gl_FragCoord.xy );
  vec4 c = texelFetch( tBodies, AT, 0 );
  float slot = c.g;
  vec4 switches = rules( slot );
  c.g = switches.r;
  float owner = slot;
  float pixel = pixelAt( c.r );
  float limit = uStep * ink( slot ).a * pixel;
  float lap = ${writeGlslFloat(CARTOON_LINE_RULES.lap)} * limit;
  bool flat_ = fract( c.g ) == 0.5;
  bool plain = fract( c.g ) == 0.0;
  float best = 0.0, hard = 0.0;
  vec2 across = vec2( 0.0 ); // the doubled angle from the pixel to its neighbour
  for ( int k = 0; k < 8; k ++ ) {
    ivec2 o = k < 4
      ? ( k == 0 ? ivec2( 1, 0 ) : k == 1 ? ivec2( 0, 1 ) : k == 2 ? ivec2( 1, 1 ) : ivec2( 1, - 1 ) )
      : ( k == 4 ? ivec2( - 1, 0 ) : k == 5 ? ivec2( 0, - 1 ) : k == 6 ? ivec2( - 1, - 1 ) : ivec2( - 1, 1 ) );
    vec4 n = facet( o );
    float reach = length( vec2( o ) );
    float strength = 0.0;
    float source = slot;
    if ( c.g > 0.0 && ! flat_ && n.g == 0.0 && switches.g > 0.0 ) {
      strength = 2.0;
      if ( o.x == 0 || o.y == 0 ) hard = 1.0;
    } else if ( c.g > 0.0 && ! flat_ ) {
      if ( switches.b > 0.0 ) strength = jump( c, n, o, limit, lap );
      if ( switches.a > 0.0 && plain && n.g == c.g )
        strength = max( strength, crease( c, n, o, pixel ) );
    }
    if ( k < 4 && c.g >= 0.0 ) {
      float lip = gap( o, c.rg, widthAt( c.g == 0.0 ? depthNear() : c.r ) / reach, lap );
      if ( lip != 0.0 ) { source = lip; strength = 2.0; }
    }
    if ( strength > 0.0 ) {
      strength = min( strength, 2.0 );
      vec2 u = vec2( o ) / reach;
      across += strength * strength * vec2( u.x * u.x - u.y * u.y, 2.0 * u.x * u.y );
      if ( ( o.x == 0 || o.y == 0 ) && strength > best ) {
        owner = source;
        best = strength;
      }
    }
  }
  vec2 along = dot( across, across ) > 0.0 ? - normalize( across ) : vec2( 0.0 );
  fragColor = vec4( 0.5 * best, 0.5 + 0.5 * along, hard );
  #ifdef MATERIAL_INK
    // A positive slot is hard, a negative one follows the line threshold.
    fragColor.a = best == 0.0 ? 0.0 : hard > 0.0 ? owner : -owner;
  #endif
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

/**
 * Mean strength over a length from here on, from pixel to pixel along the row of starts.
 * An outline is no part of a line that runs into it, or it would lend its strength to every short tick.
 * A row on a slant runs in stairs, so only a walk that takes each stair
 * reads the same mean at every angle.
 */
float follow( const in vec2 start, const in float width ) {
  const vec2 AROUND[ 8 ] = vec2[ 8 ]( vec2( 1, 0 ), vec2( 0, 1 ), vec2( - 1, 0 ), vec2( 0, - 1 ), vec2( 1, 1 ), vec2( 1, - 1 ), vec2( - 1, - 1 ), vec2( - 1, 1 ) );
  float most = min( ${writeGlslFloat(CARTOON_LINE_RULES.hold)} * width, ${writeGlslFloat(CARTOON_LINE_RULES.walk)} );
  vec2 way = start, place = vec2( 0.0 );
  float sum = 0.0, gone = 0.0;
  for ( int k = 0; k < ${CARTOON_LINE_RULES.walk} && gone < most; k ++ ) {
    vec2 at = round( place ), go = vec2( 0.0 );
    float best = 0.0, strength = 0.0;
    for ( int o = 0; o < 8; o ++ ) {
      float ahead = dot( normalize( AROUND[ o ] ), way );
      if ( ahead <= max( 0.5, best ) ) continue;
      vec4 one = mark( ivec2( at + AROUND[ o ] ) );
      if ( one.a > 0.0 || one.r < ${writeGlslFloat(CARTOON_LINE_RULES.held[0] / 2)} ) continue;
      best = ahead;
      go = AROUND[ o ];
      // A start that runs across the way belongs to a scribble.
      float with_ = dot( tangent( 2.0 * one.gb - 1.0 ), way );
      strength = one.r * min( 1.0, 2.0 * with_ * with_ );
    }
    if ( best > 0.0 ) {
      float pace = length( go );
      sum += pace * strength;
      gone += pace;
      place = at + go;
      way = normalize( ${writeGlslFloat(CARTOON_LINE_RULES.stiff)} * way + go / pace );
    } else {
      gone += 1.0;
      place += way;
    }
  }
  return sum / gone;
}

/** The mean of both sides. A long line holds to its end, where only one side has any. */
float held( const in float one, const in float other ) {
  return max( 0.5 * ( one + other ), ${writeGlslFloat(CARTOON_LINE_RULES.end)} * max( one, other ) );
}

float reaches( const in vec2 way, const in float width ) {
  for ( float k = 1.0; k <= ceil( ${writeGlslFloat(CARTOON_LINE_RULES.bridge)} * width ); k ++ ) {
    vec4 found = sampleMark( ivec2( round( k * way ) ) );
    if ( found.r >= 0.25 ) {
      #ifdef MATERIAL_INK
        return abs( found.a );
      #else
        return 1.0;
      #endif
    }
  }
  return 0.0;
}

/**
 * Whether a stronger start lies across the line, so that one line has one row of starts.
 * The outline of a body takes in what runs along it, or the two would fill the
 * strip between them.
 */
bool weaker( const in vec4 own, const in vec2 way, const in float width ) {
  if ( own.r == 0.0 ) return false;
  vec2 across = vec2( - way.y, way.x );
  float most = ceil( ( own.a == 0.0 ? ${writeGlslFloat(CARTOON_LINE_RULES.beside)} : 1.0 ) * width );
  for ( float k = - most; k <= most; k ++ ) {
    ivec2 at = ivec2( round( k * across ) );
    if ( at == ivec2( 0 ) ) continue;
    vec4 one = mark( at );
    if ( one.a < own.a || ( one.a == own.a && abs( k ) > ceil( width ) ) ) continue;
    if ( one.a > own.a || one.r > own.r || ( one.r == own.r && k < 0.0 ) ) return true;
  }
  return false;
}

void main() {
  AT = ivec2( gl_FragCoord.xy );
  vec4 own = mark( ivec2( 0 ) );
  float keep = own.a;
  vec2 centre = body( ivec2( 0 ) );
  float width = widthAt( centre.r );
  #ifdef MATERIAL_INK
    float owner = abs( sampleMark( ivec2( 0 ) ).a );
    float depth = owner == centre.g ? centre.r : depthNear();
    float projected = min( ink( owner ).a, uStroke / pixelAt( depth ) );
    width = max( projected, ${writeGlslFloat(CARTOON_LINE_RULES.finest)} );
  #endif
  vec2 way = around();
  bool less = weaker( own, way, width );
  if ( less ) keep = 0.0;
  else if ( keep == 0.0 && way != vec2( 0.0 ) ) {
    // Two ends of one line face each other across a pixel without a start.
    float open_ = own.r > 0.0 ? 1.0 : 0.0;
    if ( open_ == 0.0 && mark( ivec2( round( vec2( - way.y, way.x ) ) ) ).r == 0.0 &&
         mark( ivec2( round( vec2( way.y, - way.x ) ) ) ).r == 0.0 ) {
      float a = reaches( way, width ), b = reaches( - way, width );
      if ( a == b && a != 0.0 ) {
        open_ = 1.0;
        #ifdef MATERIAL_INK
          owner = a;
          projected = min( ink( owner ).a, uStroke / pixelAt( depth ) );
        #endif
      }
    }
    if ( open_ > 0.0 )
      keep = open_ * smoothstep( ${writeGlslFloat(CARTOON_LINE_RULES.held[0])}, ${writeGlslFloat(CARTOON_LINE_RULES.held[1])}, held( follow( way, width ), follow( - way, width ) ) );
  }
  float slant = max( abs( way.x ), abs( way.y ) );
  fragColor = vec4( keep / ( MARK * ( slant == 0.0 ? 1.0 : slant ) ) );
  #ifdef MATERIAL_INK
    fragColor.gba = vec3( owner, projected, depth );
  #endif
}
`,

  spread: /* glsl */ `${COMMON}
void main() {
  AT = ivec2( gl_FragCoord.xy );
  #ifdef MATERIAL_INK
  fragColor = gather( ivec2( 1, 0 ) );
  #else
  float sigma = sigmaOf( widthNear() );
  int reach = filterReach( sigma );
  float sum = 0.0;
  for ( int x = - reach; x <= reach; x ++ )
    sum += mark( ivec2( x, 0 ) ).r * exp( - 0.5 * float( x * x ) / ( sigma * sigma ) );
  // A row of marks fills the bell, so the sum fits the picture.
  fragColor = vec4( sum / ( 2.5066 * sigma ) );
  #endif
}
`,

  stroke: /* glsl */ `${COMMON}
uniform vec2 uTile;
/** Within a disc: the share of masses, that of the background, the depth of the masses times their share and the nearest depth. */
vec4 around( const in float ring, out float owner ) {
  vec4 found = vec4( 0.0, 0.0, 0.0, 1e9 );
  owner = 0.0;
  for ( int k = 0; k < 24; k ++ ) {
    float a = float( k ) * 2.399963;
    vec2 q = body( ivec2( round( ring * sqrt( ( float( k ) + 0.5 ) / 24.0 ) * vec2( cos( a ), sin( a ) ) ) ) );
    if ( q.g < 0.0 ) found.xz += vec2( 1.0, q.r ) / 24.0;
    if ( q.g == 0.0 ) found.y += 1.0 / 24.0;
    else if ( q.r < found.w ) { found.w = q.r; owner = q.g; }
  }
  return found;
}
float hole( const in float mass ) { return smoothstep( ${writeGlslFloat(CARTOON_LINE_RULES.hole - CARTOON_LINE_RULES.soft.hole)}, ${writeGlslFloat(CARTOON_LINE_RULES.hole + CARTOON_LINE_RULES.soft.hole)}, mass ); }

void main() {
  AT = ivec2( gl_FragCoord.xy ) + ivec2( uTile );
  vec2 centre = body( ivec2( 0 ) );
  float depth = depthNear();
  float rim;
  // The middle of a hole takes its width from the bodies around it.
  if ( centre.g == 0.0 && depth == 1e9 ) depth = around( ${writeGlslFloat(CARTOON_LINE_RULES.rim * CARTOON_LINE_RULES.wide)} * uWidth, rim ).w;
  float width = widthAt( depth );
  #ifdef MATERIAL_INK
  vec4 start = gather( ivec2( 0, 1 ) );
  float sum = start.r;
  float owner = start.g;
  float projected = start.b;
  if ( owner != 0.0 ) width = max( projected, ${writeGlslFloat(CARTOON_LINE_RULES.finest)} );
  float sigma = sigmaOf( width );
  #else
  float sigma = sigmaOf( width );
  int reach = filterReach( sigma );
  float sum = 0.0;
  for ( int y = - reach; y <= reach; y ++ )
    sum += mark( ivec2( 0, y ) ).r * exp( - 0.5 * float( y * y ) / ( sigma * sigma ) );
  #endif
  // A straight line of marks sums to one on itself and falls as the bell beside it.
  float distance_ = sigma * sqrt( max( 0.0, - 2.0 * log( max( 1e-6, MARK * sum ) ) ) );
  float line = 1.0 - smoothstep( 0.5 * width - 0.5, 0.5 * width + 0.5, distance_ );

  float ring = max( ${writeGlslFloat(CARTOON_LINE_RULES.rim)} * width, ${writeGlslFloat(CARTOON_LINE_RULES.disc)} );
  vec4 found = around( ring, rim );
  #ifdef MATERIAL_INK
    float edge = line;
    line = 0.0;
    if ( rim != 0.0 && ink( rim ).a != uWidth ) {
      width = max( min( ink( rim ).a, uStroke / pixelAt( found.w ) ), ${writeGlslFloat(CARTOON_LINE_RULES.finest)} );
      ring = max( ${writeGlslFloat(CARTOON_LINE_RULES.rim)} * width, ${writeGlslFloat(CARTOON_LINE_RULES.disc)} );
      found = around( ring, rim );
    }
  #endif
  // Across a straight rim the share changes by 2 / pi over one radius.
  float half_ = 0.3183 * width / ring;
  if ( found.y > ${writeGlslFloat(CARTOON_LINE_RULES.open)} )
    line = max( line, 1.0 - smoothstep( half_, half_ + ${writeGlslFloat(CARTOON_LINE_RULES.soft.rim)}, abs( found.x - 0.5 ) ) );
  // A gap narrower than a line cannot be drawn, so it closes.
  if ( centre.g >= 0.0 ) line = max( line, hole( found.x ) );
  if ( centre.g == 0.0 ? depth < 1e9 : centre.g > 0.0 && found.x > ${writeGlslFloat(CARTOON_LINE_RULES.within)} ) {
    ring *= ${writeGlslFloat(CARTOON_LINE_RULES.wide)};
    float outer;
    found = around( ring, outer );
    if ( rim == 0.0 ) rim = outer;
    // What shows through a wider hole, but deeper than the hole is wide, is out of the light.
    if ( centre.g == 0.0 || centre.r * found.x - found.z > 2.0 * ring * pixelAt( centre.r ) * found.x )
      line = max( line, hole( found.x ) );
    // The outline of a small hole in any body leaves less of it than a line is wide.
    if ( centre.g == 0.0 )
      line = max( line, 1.0 - smoothstep( ${writeGlslFloat(CARTOON_LINE_RULES.pore - CARTOON_LINE_RULES.soft.pore)}, ${writeGlslFloat(CARTOON_LINE_RULES.pore + CARTOON_LINE_RULES.soft.pore)}, found.y ) );
  }

  #ifdef MATERIAL_INK
    if ( rim == 0.0 || ( centre.g > 0.0 ? rules( rim ).b : rules( rim ).g ) == 0.0 ) line = 0.0;
    if ( line > edge ) {
      owner = rim;
      projected = min( ink( rim ).a, uStroke / pixelAt( depth ) );
    }
    line = max( line, edge ) * min( 1.0, projected / ${writeGlslFloat(CARTOON_LINE_RULES.finest)} );
    fragColor = vec4( mix( vec3( 1.0 ), ink( owner ).rgb, line ), 1.0 );
  #else
    line *= min( 1.0, strokeAt( depth ) / ${writeGlslFloat(CARTOON_LINE_RULES.finest)} );
    fragColor = vec4( mix( vec3( 1.0 ), uColor, line ), 1.0 );
  #endif
}
`,
};
