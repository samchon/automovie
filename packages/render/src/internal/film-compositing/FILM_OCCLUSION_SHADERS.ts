import type { AutoMovieRenderFilmOcclusionShaders } from "../../scene/lighting/AutoMovieRenderFilmOcclusionShaders";

/**
 * The GLSL ES 3.00 sources of the film's ambient occlusion, documented on
 * {@link AutoMovieRenderFilmOcclusionShaders}.
 */
export const FILM_OCCLUSION_SHADERS: AutoMovieRenderFilmOcclusionShaders.ISources =
  {
    occlusion: /* glsl */ `precision highp float;
precision highp int;
uniform highp sampler2D tDepth;
uniform sampler2D tNormal;
uniform mat4 uProjection;
uniform mat4 uInverseProjection;
uniform vec2 uResolution;
uniform float uRadius;
uniform float uFalloff;
uniform float uThin;
uniform int uDirections;
uniform int uSteps;
uniform float uSample;
in vec2 vUv;
out vec4 outColor;
const float PI = 3.141592653589793;
bool onScreen( vec2 uv ) {
	return all( greaterThanEqual( uv, vec2( 0.0 ) ) ) && all( lessThan( uv, vec2( 1.0 ) ) );
}
vec3 viewAt( vec2 uv ) {
	float depth = texture( tDepth, uv ).r;
	vec4 p = uInverseProjection * vec4( uv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0 );
	return p.xyz / p.w;
}
float bayer( ivec2 pixel ) {
	int x = pixel.x & 3;
	int y = pixel.y & 3;
	int m[16] = int[16]( 0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5 );
	return float( m[ x + 4 * y ] ) / 16.0;
}
// Cosine-weighted visibility of a slice from the view direction to the horizon
// h, for a normal n away from the view (Jimenez and others 2016, equation 7).
float arc( float h, float n ) {
	return ( cos( n ) + 2.0 * h * sin( n ) - cos( 2.0 * h - n ) ) / 4.0;
}
// How much a surface at this offset hides: all of it near the point and none
// of it at the radius. Depth away from the eye counts more for thin surfaces.
float hides( vec3 d, vec3 v ) {
	float reach = length( d + uThin * dot( d, v ) * v );
	return clamp( ( uRadius - reach ) / ( uRadius * uFalloff ), 0.0, 1.0 );
}
void main() {
	float depth = texture( tDepth, vUv ).r;
	if ( depth >= 1.0 ) { outColor = vec4( 1.0 ); return; }
	vec3 p = viewAt( vUv );
	vec3 n = normalize( texture( tNormal, vUv ).xyz * 2.0 - 1.0 );
	vec3 v = uProjection[ 3 ][ 3 ] == 1.0 ? vec3( 0.0, 0.0, 1.0 ) : normalize( - p );
	float scale = uProjection[ 3 ][ 3 ] == 1.0 ? 1.0 : 1.0 / - p.z;
	float pixels = uProjection[ 1 ][ 1 ] * uRadius * scale * 0.5 * uResolution.y;
	float turn = bayer( ivec2( gl_FragCoord.xy ) ) + uSample * 2.399963229728653 / PI;
	float visibility = 0.0;
	float unoccluded = 0.0;
	float facing = dot( n, v );
	for ( int slice = 0; slice < uDirections; ++ slice ) {
		float phi = PI * ( float( slice ) + turn ) / float( uDirections );
		vec2 direction = vec2( cos( phi ), sin( phi ) );
		vec3 along = vec3( direction, 0.0 );
		vec3 ortho = along - dot( along, v ) * v;
		vec3 axis = normalize( cross( along, v ) );
		vec3 projected = n - axis * dot( n, axis );
		float length_ = length( projected );
		float cosN = clamp( dot( projected, v ) / max( length_, 1e-6 ), -1.0, 1.0 );
		float angleN = sign( dot( ortho, projected ) ) * acos( cosN );
		// Integrating the same slice at its two tangent horizons gives
		// cos(N) + N sin(N). A few discrete slices need not average to one.
		unoccluded += length_ * ( cos( angleN ) + angleN * sin( angleN ) );
		// Texel rounding moves a sample off this slice. Project it back
		// parallel to the surface tangent, preserving its normal height.
		// Scale both terms by n.v to avoid dividing at grazing incidence.
		vec3 tangent = facing * axis - dot( n, axis ) * v;
		// Each sample hides the arc by which it raises the horizon, weighted by
		// its own distance: the per-sample attenuation of Bavoil and Sainz.
		float h1 = angleN + PI / 2.0;
		float h0 = angleN - PI / 2.0;
		float seen = arc( h0, angleN ) + arc( h1, angleN );
		for ( int step_ = 0; step_ < uSteps; ++ step_ ) {
			float share = ( float( step_ ) + 0.5 ) / float( uSteps );
			// Equal factors of distance, so that a thing is met by its size over its
			// distance. Nearer than one pixel lies only the texel of the point itself.
			vec2 offset = round( direction * pow( max( pixels, 1.0 ), share ) ) / uResolution;
			// postprocessing a1f1035 src/materials/glsl/ssao.frag:150-156.
			// A clamped edge depth cannot locate a point on an off-screen ray.
			vec3 d0 = viewAt( vUv + offset ) - p;
			vec3 d1 = viewAt( vUv - offset ) - p;
			vec3 s0 = facing * d0 - dot( d0, axis ) * tangent;
			vec3 s1 = facing * d1 - dot( d1, axis ) * tangent;
			float w0 = hides( d0, v );
			float w1 = hides( d1, v );
			if ( onScreen( vUv + offset ) && w0 > 0.0 && dot( s0, s0 ) > 0.0 && facing > 0.0 ) {
				float h = min( h1, acos( clamp( dot( normalize( s0 ), v ), -1.0, 1.0 ) ) );
				seen -= w0 * ( arc( h1, angleN ) - arc( h, angleN ) );
				h1 = h;
			}
			if ( onScreen( vUv - offset ) && w1 > 0.0 && dot( s1, s1 ) > 0.0 && facing > 0.0 ) {
				float h = max( h0, - acos( clamp( dot( normalize( s1 ), v ), -1.0, 1.0 ) ) );
				seen -= w1 * ( arc( h0, angleN ) - arc( h, angleN ) );
				h0 = h;
			}
		}
		visibility += length_ * seen;
	}
	outColor = vec4( clamp( visibility / unoccluded, 0.0, 1.0 ), 0.0, 0.0, 1.0 );
}
`,
    blur: /* glsl */ `precision highp float;
precision highp int;
uniform sampler2D tVisibility;
uniform highp sampler2D tDepth;
uniform sampler2D tNormal;
uniform mat4 uProjection;
uniform mat4 uInverseProjection;
uniform vec2 uResolution;
in vec2 vUv;
out vec4 outColor;
vec3 viewAt( vec2 uv ) {
	float depth = texture( tDepth, uv ).r;
	vec4 p = uInverseProjection * vec4( uv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0 );
	return p.xyz / p.w;
}
void main() {
	if ( texture( tDepth, vUv ).r >= 1.0 ) { outColor = vec4( 1.0 ); return; }
	vec3 centre = viewAt( vUv );
	vec3 n = normalize( texture( tNormal, vUv ).xyz * 2.0 - 1.0 );
	// One pixel's size in the scene at the centre's depth.
	float pixel = 2.0 * ( uProjection[ 3 ][ 3 ] == 1.0 ? 1.0 : - centre.z ) / ( uProjection[ 1 ][ 1 ] * uResolution.y );
	float sum = 0.0;
	float weight = 0.0;
	for ( int y = -2; y < 2; ++ y )
		for ( int x = -2; x < 2; ++ x ) {
			vec2 uv = vUv + vec2( float( x ), float( y ) ) / uResolution;
			// A neighbour counts by how far it lies off the centre's plane.
			float off = dot( n, viewAt( uv ) - centre ) / pixel;
			float w = exp( - off * off );
			sum += w * texture( tVisibility, uv ).r;
			weight += w;
		}
	outColor = vec4( sum / weight, 0.0, 0.0, 1.0 );
}
`,
  };
