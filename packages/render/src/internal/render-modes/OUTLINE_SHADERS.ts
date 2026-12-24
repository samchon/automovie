/** What all three programs begin with. */
const COMMON: string = /* glsl */ `
precision highp float;
precision highp int;
out vec4 fragColor;
/** Whether a pixel lies in the picture. */
bool within( const in ivec2 at, const in ivec2 size ) {
  return all( greaterThanEqual( at, ivec2( 0 ) ) ) && all( lessThan( at, size ) );
}
`;

/**
 * The programs that draw the outline from the picture `makeOutlineBodyMaterial`
 * writes, one after another.
 *
 * `lines` marks the pixels a line runs through. It compares each pixel with its
 * four neighbours, and the line belongs to the nearer of the two, so it is one
 * pixel wide and lies on the body it bounds:
 *
 * - bodies: the neighbour is background or another body;
 * - steps: the same body goes on farther away. Each pixel's facet spans a plane,
 *   and the other pixel lies off both planes by the step alone, however steep
 *   the surface is seen. A round surface falls by one pixel's size at most
 *   between two pixels at its limb, so three sizes are a step;
 * - folds: the shading normals of one body turn by more than the angle, as at
 *   the edge of a box. A surface with averaged normals has none.
 *
 * `rows` writes the distance to the nearest mark along the row, and `strokes`
 * the least of the distances over the column. That is the exact distance to the
 * line, at a cost that grows with the width and not with its square.
 *
 * @reference Decaudin 1996, Cartoon-Looking Rendering of 3D-Scenes, INRIA research report 2919: contours at discontinuities of a depth and a normal picture; https://inria.hal.science/inria-00073780
 * @reference Felzenszwalb and Huttenlocher 2012, Distance Transforms of Sampled Functions, Theory of Computing 8: the squared distance taken along rows and then along columns; https://doi.org/10.4086/toc.2012.v008a019
 */
export const OUTLINE_SHADERS: Readonly<
  Record<"vertex" | "lines" | "rows" | "strokes", string>
> = {
  vertex: /* glsl */ `precision highp float;
in vec3 position;
void main() {
  gl_Position = vec4( position.xy, 0.0, 1.0 );
}`,

  lines: /* glsl */ `${COMMON}
uniform highp sampler2D tBody;
uniform highp sampler2D tTurn;
uniform mat4 uInverse; // of the projection
uniform bool uStraight; // a projection without perspective
uniform bool uBodies;
uniform bool uSteps;
uniform bool uFolds;
uniform float uTurn; // cosine of the angle of a fold
const float STEP = 3.0; // sizes of a pixel

float depthOf( const in vec4 body ) { return uStraight ? body.r : abs( body.r ); }
vec3 faceOf( const in vec4 body ) {
  float z = sqrt( max( 0.0, 1.0 - dot( body.ba, body.ba ) ) );
  return vec3( body.ba, ! uStraight && body.r < 0.0 ? - z : z );
}
/** The place in camera space seen through the middle of a pixel. */
vec3 place( const in ivec2 at, const in float depth ) {
  vec2 screen = 2.0 * ( vec2( at ) + 0.5 ) / vec2( textureSize( tBody, 0 ) ) - 1.0;
  vec4 seen = uInverse * vec4( screen, 0.0, 1.0 );
  vec3 ray = seen.xyz / seen.w;
  return uStraight ? vec3( ray.xy, - depth ) : ray * ( depth / - ray.z );
}

void main() {
  ivec2 at = ivec2( gl_FragCoord.xy );
  vec4 own = texelFetch( tBody, at, 0 );
  fragColor = vec4( 0.0 );
  if ( own.g == 0.0 ) return;
  float depth = depthOf( own );
  vec3 here = place( at, depth );
  vec3 face = faceOf( own );
  vec3 turn = texelFetch( tTurn, at, 0 ).xyz;
  for ( int k = 0; k < 4; k ++ ) {
    ivec2 to = at + ( k == 0 ? ivec2( 1, 0 ) : k == 1 ? ivec2( 0, 1 ) : k == 2 ? ivec2( - 1, 0 ) : ivec2( 0, - 1 ) );
    if ( ! within( to, textureSize( tBody, 0 ) ) ) continue;
    vec4 other = texelFetch( tBody, to, 0 );
    if ( other.g == 0.0 ) {
      if ( uBodies ) fragColor = vec4( 1.0 );
      continue;
    }
    bool first = k < 2; // of two pixels that a rule cannot tell apart
    float beyond = depthOf( other );
    bool nearer = depth < beyond || ( depth == beyond && first );
    if ( other.g != own.g ) {
      if ( uBodies && nearer ) fragColor = vec4( 1.0 );
      continue;
    }
    vec3 way = place( to, beyond ) - here;
    float size = length( place( to, depth ) - here );
    if ( uSteps && nearer && max( abs( dot( face, way ) ), abs( dot( faceOf( other ), way ) ) ) > STEP * size )
      fragColor = vec4( 1.0 );
    if ( uFolds && first && dot( turn, texelFetch( tTurn, to, 0 ).xyz ) < uTurn )
      fragColor = vec4( 1.0 );
  }
}`,

  rows: /* glsl */ `${COMMON}
uniform sampler2D tLines;
uniform int uReach;
void main() {
  ivec2 at = ivec2( gl_FragCoord.xy );
  float least = 1e4;
  for ( int x = - uReach; x <= uReach; x ++ ) {
    ivec2 to = at + ivec2( x, 0 );
    if ( within( to, textureSize( tLines, 0 ) ) && texelFetch( tLines, to, 0 ).r > 0.5 )
      least = min( least, abs( float( x ) ) );
  }
  fragColor = vec4( least );
}`,

  strokes: /* glsl */ `${COMMON}
uniform highp sampler2D tRows;
uniform int uReach;
uniform float uWidth;
uniform vec2 uOrigin; // of the picture in its target
void main() {
  ivec2 at = ivec2( gl_FragCoord.xy - uOrigin );
  float least = 1e4;
  for ( int y = - uReach; y <= uReach; y ++ ) {
    ivec2 to = at + ivec2( 0, y );
    if ( within( to, textureSize( tRows, 0 ) ) )
      least = min( least, length( vec2( texelFetch( tRows, to, 0 ).r, float( y ) ) ) );
  }
  // A line thinner than a pixel covers as much less of it.
  float share = clamp( 0.5 * uWidth + 0.5 - least, 0.0, 1.0 ) * min( uWidth, 1.0 );
  fragColor = vec4( vec3( share ), 1.0 );
}`,
};
