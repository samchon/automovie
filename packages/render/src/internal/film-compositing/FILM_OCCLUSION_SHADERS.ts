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
void main() {
	float depth = texture( tDepth, vUv ).r;
	if ( depth >= 1.0 ) { outColor = vec4( 1.0 ); return; }
	vec3 p = viewAt( vUv );
	vec3 n = normalize( texture( tNormal, vUv ).xyz * 2.0 - 1.0 );
	vec3 v = uProjection[ 3 ][ 3 ] == 1.0 ? vec3( 0.0, 0.0, 1.0 ) : normalize( - p );
	float scale = uProjection[ 3 ][ 3 ] == 1.0 ? 1.0 : 1.0 / max( - p.z, 1e-6 );
	float pixels = uProjection[ 1 ][ 1 ] * uRadius * scale * 0.5 * uResolution.y;
	float turn = bayer( ivec2( gl_FragCoord.xy ) ) + uSample * 2.399963229728653 / PI;
	float visibility = 0.0;
	float unoccluded = 0.0;
	float facing = dot( n, v );
	for ( int slice = 0; slice < 4; ++ slice ) {
		float phi = PI * ( float( slice ) + turn ) / 4.0;
		vec2 direction = vec2( cos( phi ), sin( phi ) );
		vec3 along = vec3( direction, 0.0 );
		vec3 ortho = along - dot( along, v ) * v;
		vec3 axis = normalize( cross( along, v ) );
		vec3 projected = n - axis * dot( n, axis );
		float length_ = length( projected );
		float cosN = clamp( dot( projected, v ) / max( length_, 1e-6 ), -1.0, 1.0 );
		float angleN = sign( dot( ortho, projected ) ) * acos( cosN );
		// Integrating the same slice at its two tangent horizons gives
		// cos(N) + N sin(N). Four discrete slices need not average to one.
		unoccluded += length_ * ( cos( angleN ) + angleN * sin( angleN ) );
		// Texel rounding moves a sample off this slice. Project it back
		// parallel to the surface tangent, preserving its normal height.
		// Scale both terms by n.v to avoid dividing at grazing incidence.
		vec3 tangent = facing * axis - dot( n, axis ) * v;
		float high = cos( angleN + PI / 2.0 );
		float low = cos( angleN - PI / 2.0 );
		for ( int step_ = 0; step_ < 8; ++ step_ ) {
			float share = ( float( step_ ) + 0.5 ) / 8.0;
			vec2 offset = round( direction * ( pixels * share * share + 1.3 ) ) / uResolution;
			// postprocessing a1f1035 src/materials/glsl/ssao.frag:150-156.
			// A clamped edge depth cannot locate a point on an off-screen ray.
			vec3 d0 = viewAt( vUv + offset ) - p;
			vec3 d1 = viewAt( vUv - offset ) - p;
			float l0 = length( d0 );
			float l1 = length( d1 );
			vec3 s0 = facing * d0 - dot( d0, axis ) * tangent;
			vec3 s1 = facing * d1 - dot( d1, axis ) * tangent;
			if ( onScreen( vUv + offset ) && l0 > 1e-6 && l0 < uRadius && facing > 0.0 )
				high = max( high, dot( normalize( s0 ), v ) );
			if ( onScreen( vUv - offset ) && l1 > 1e-6 && l1 < uRadius && facing > 0.0 )
				low = max( low, dot( normalize( s1 ), v ) );
		}
		float h0 = - acos( clamp( low, -1.0, 1.0 ) );
		float h1 = acos( clamp( high, -1.0, 1.0 ) );
		h0 = angleN + max( h0 - angleN, - PI / 2.0 );
		h1 = angleN + min( h1 - angleN, PI / 2.0 );
		float arc0 = ( cos( angleN ) + 2.0 * h0 * sin( angleN ) - cos( 2.0 * h0 - angleN ) ) / 4.0;
		float arc1 = ( cos( angleN ) + 2.0 * h1 * sin( angleN ) - cos( 2.0 * h1 - angleN ) ) / 4.0;
		visibility += length_ * ( arc0 + arc1 );
	}
	outColor = vec4( clamp( visibility / unoccluded, 0.0, 1.0 ), 0.0, 0.0, 1.0 );
}
`,
    blur: /* glsl */ `precision highp float;
precision highp int;
uniform sampler2D tVisibility;
uniform highp sampler2D tDepth;
uniform mat4 uInverseProjection;
uniform vec2 uResolution;
in vec2 vUv;
out vec4 outColor;
float viewDepth( vec2 uv ) {
	float depth = texture( tDepth, uv ).r;
	vec4 p = uInverseProjection * vec4( uv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0 );
	return - p.z / p.w;
}
void main() {
	float centre = viewDepth( vUv );
	float sum = 0.0;
	float weight = 0.0;
	for ( int y = -2; y < 2; ++ y )
		for ( int x = -2; x < 2; ++ x ) {
			vec2 uv = vUv + vec2( float( x ), float( y ) ) / uResolution;
			float w = abs( viewDepth( uv ) - centre ) <= 0.05 * abs( centre ) ? 1.0 : 0.0;
			sum += w * texture( tVisibility, uv ).r;
			weight += w;
		}
	outColor = vec4( weight > 0.0 ? sum / weight : texture( tVisibility, vUv ).r, 0.0, 0.0, 1.0 );
}
`,
  };
