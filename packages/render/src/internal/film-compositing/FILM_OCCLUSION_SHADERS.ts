import type { AutoMovieRenderFilmOcclusionShaders } from "../../scene/lighting/AutoMovieRenderFilmOcclusionShaders";
import { BAYER_GLSL } from "../raster-processing/BAYER_GLSL";

/**
 * The GLSL ES 3.00 sources of the film's ambient occlusion, documented on
 * {@link AutoMovieRenderFilmOcclusionShaders}.
 *
 * @reference [postprocessing](https://github.com/pmndrs/postprocessing): the test at
 * the edge of the screen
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
uniform int uBlock;
uniform vec2 uCell;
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
${BAYER_GLSL}
// Cosine-weighted visibility of a slice from the view direction to the horizon
// h, for a normal n away from the view (Jimenez and others 2016, equation 7).
float arc( float h, float n, float cosN, float sinN ) {
	return ( cosN + 2.0 * h * sinN - cos( 2.0 * h - n ) ) / 4.0;
}
// How much a surface at this offset hides: all of it near the point and none
// of it at the radius. Depth away from the eye counts more for thin surfaces.
float hides( vec3 d, vec3 v ) {
	float reach = length( d + uThin * dot( d, v ) * v );
	return clamp( ( uRadius - reach ) / ( uRadius * uFalloff ), 0.0, 1.0 );
}
void main() {
	// The one texel of the raster that is measured for its block.
	vec2 texel = min( floor( gl_FragCoord.xy ) * float( uBlock ) + uCell, uResolution - 1.0 );
	vec2 at = uBlock > 1 ? ( texel + 0.5 ) / uResolution : vUv;
	float depth = texture( tDepth, at ).r;
	if ( depth >= 1.0 ) { outColor = vec4( 1.0 ); return; }
	vec3 p = viewAt( at );
	vec3 n = normalize( texture( tNormal, at ).xyz * 2.0 - 1.0 );
	vec3 v = uProjection[ 3 ][ 3 ] == 1.0 ? vec3( 0.0, 0.0, 1.0 ) : normalize( - p );
	float scale = uProjection[ 3 ][ 3 ] == 1.0 ? 1.0 : 1.0 / - p.z;
	float pixels = uProjection[ 1 ][ 1 ] * uRadius * scale * 0.5 * uResolution.y;
	float logPixels = log( max( pixels, 1.0 ) );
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
		float cosAngleN = cos( angleN );
		float sinAngleN = sin( angleN );
		// Integrating the same slice at its two tangent horizons gives
		// cos(N) + N sin(N). A few discrete slices need not average to one.
		unoccluded += length_ * ( cosAngleN + angleN * sinAngleN );
		// Texel rounding moves a sample off this slice. Project it back
		// parallel to the surface tangent, preserving its normal height.
		// Scale both terms by n.v to avoid dividing at grazing incidence.
		vec3 tangent = facing * axis - dot( n, axis ) * v;
		// Each sample hides the arc by which it raises the horizon, weighted by
		// its own distance: the per-sample attenuation of Bavoil and Sainz.
		float h1 = angleN + PI / 2.0;
		float h0 = angleN - PI / 2.0;
		float arc1 = arc( h1, angleN, cosAngleN, sinAngleN );
		float arc0 = arc( h0, angleN, cosAngleN, sinAngleN );
		float seen = arc0 + arc1;
		if ( facing > 0.0 ) {
			for ( int step_ = 0; step_ < uSteps; ++ step_ ) {
				float share = ( float( step_ ) + 0.5 ) / float( uSteps );
				// Equal factors of distance, so that a thing is met by its size over its
				// distance. Nearer than one pixel lies only the texel of the point itself.
				vec2 offset = round( direction * exp( logPixels * share ) ) / uResolution;
				// postprocessing a1f1035 src/materials/glsl/ssao.frag:150-156.
				// A clamped edge depth cannot locate a point on an off-screen ray.
				vec2 uv0 = at + offset;
				if ( onScreen( uv0 ) ) {
					vec3 d0 = viewAt( uv0 ) - p;
					float w0 = hides( d0, v );
					if ( w0 > 0.0 ) {
						vec3 s0 = facing * d0 - dot( d0, axis ) * tangent;
						float s0Len2 = dot( s0, s0 );
						if ( s0Len2 > 0.0 ) {
							float h = min( h1, acos( clamp( dot( s0 * inversesqrt( s0Len2 ), v ), -1.0, 1.0 ) ) );
							if ( h < h1 ) {
								float nextArc = arc( h, angleN, cosAngleN, sinAngleN );
								seen -= w0 * ( arc1 - nextArc );
								h1 = h;
								arc1 = nextArc;
							}
						}
					}
				}
				vec2 uv1 = at - offset;
				if ( onScreen( uv1 ) ) {
					vec3 d1 = viewAt( uv1 ) - p;
					float w1 = hides( d1, v );
					if ( w1 > 0.0 ) {
						vec3 s1 = facing * d1 - dot( d1, axis ) * tangent;
						float s1Len2 = dot( s1, s1 );
						if ( s1Len2 > 0.0 ) {
							float h = max( h0, - acos( clamp( dot( s1 * inversesqrt( s1Len2 ), v ), -1.0, 1.0 ) ) );
							if ( h > h0 ) {
								float nextArc = arc( h, angleN, cosAngleN, sinAngleN );
								seen -= w1 * ( arc0 - nextArc );
								h0 = h;
								arc0 = nextArc;
							}
						}
					}
				}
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
uniform int uBlock;
uniform vec2 uCell;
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
	int block = max( uBlock, 1 );
	ivec2 corner = ( ivec2( gl_FragCoord.xy ) + block - 1 - ivec2( uCell ) ) / block;
	ivec2 last = textureSize( tVisibility, 0 ) - 1;
	float sum = 0.0;
	float weight = 0.0;
	for ( int y = -2; y < 2; ++ y )
		for ( int x = -2; x < 2; ++ x ) {
			vec2 uv = vUv + vec2( float( x ), float( y ) ) / uResolution;
			float visibility;
			if ( block > 1 ) {
				ivec2 measured = clamp( corner + ivec2( x, y ), ivec2( 0 ), last );
				uv = ( min( vec2( measured * block ) + uCell, uResolution - 1.0 ) + 0.5 ) / uResolution;
				visibility = texelFetch( tVisibility, measured, 0 ).r;
			} else visibility = texture( tVisibility, uv ).r;
			// A neighbour counts by how far it lies off the centre's plane.
			float off = dot( n, viewAt( uv ) - centre ) / pixel;
			float w = exp( - off * off );
			sum += w * visibility;
			weight += w;
		}
	// An isolated strand between samples receives no shadow from another plane.
	outColor = vec4( weight > 0.0 ? sum / weight : 1.0, 0.0, 0.0, 1.0 );
}
`,
  };
