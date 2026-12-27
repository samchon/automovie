import { BAYER_GLSL } from "../raster-processing/BAYER_GLSL";

/**
 * The GLSL ES 3.00 program that spreads diffuse light under a surface.
 *
 * Light that enters at one point leaves around it by the normalized diffusion
 * profile `R(r) = (exp(-r/d) + exp(-r/3d)) / (8 pi d r)` of Christensen and
 * Burley. Its mean square distance is `14 d^2`, so a spread of deviation `s`
 * along each axis has `d = s / sqrt(7)`, for each colour on its own.
 *
 * Up to 64 points follow the profile of the widest colour by its exact inverse
 * distribution (Golubev), turned by a 4 x 4 pattern and by another part of a turn
 * in each sample of a frame, and each colour weighs
 * them by its own profile at the true distance through space. Texels without a
 * scattering surface are left out, and the weights are divided by their sum.
 * Against the profile's integral across a border of light the mean error is
 * under 0.007 for deviations of 1 to 40 pixels.
 *
 * The samples of one frame share 256 points between them, at least 8 in each and
 * each at its own part of every step of the distribution. Their mean lies nearer
 * to the integral than one sample of 64 points does.
 *
 * A texel beside a surface takes the light of the neighbour it touches, for the
 * samples of a multisampled edge. Below half a pixel nothing is spread.
 *
 * @reference Per Christensen and Brent Burley, "Approximate Reflectance Profiles
 *   for Efficient Subsurface Scattering", Pixar Technical Memo 15-04, 2015
 * @reference Evgenii Golubev, "Sampling Burley's Normalized Diffusion Profiles", 2019
 */
export const SUBSURFACE_BLUR_SHADER: string = /* glsl */ `precision highp float;
precision highp int;
uniform sampler2D tLight;
uniform sampler2D tSpread;
uniform highp sampler2D tDepth;
uniform mat4 uProjection;
uniform mat4 uInverseProjection;
uniform vec4 uView;
uniform float automovieFilmSample[ 2 ];
out vec4 outColor;
float viewDepth( ivec2 at ) {
	vec2 uv = ( vec2( at ) + 0.5 - uView.xy ) / uView.zw;
	vec4 p = uInverseProjection * vec4( uv * 2.0 - 1.0, texelFetch( tDepth, at, 0 ).r * 2.0 - 1.0, 1.0 );
	return - p.z / p.w;
}
bool scatters( ivec2 at ) {
	return all( greaterThanEqual( at, ivec2( 0 ) ) ) && all( lessThan( at, textureSize( tSpread, 0 ) ) ) && texelFetch( tSpread, at, 0 ).a > 0.5;
}
${BAYER_GLSL}
void main() {
	ivec2 centre = ivec2( gl_FragCoord.xy );
	if ( ! scatters( centre ) ) {
		bool found = false;
		for ( int k = 0; k < 9 && ! found; ++ k ) {
			ivec2 at = ivec2( gl_FragCoord.xy ) + ivec2( k % 3 - 1, k / 3 - 1 );
			if ( scatters( at ) ) { centre = at; found = true; }
		}
		if ( ! found ) { outColor = vec4( 0.0 ); return; }
	}
	vec3 light = texelFetch( tLight, centre, 0 ).rgb;
	float z = viewDepth( centre );
	vec3 d = texelFetch( tSpread, centre, 0 ).rgb / 2.6457513;
	float widest = max( d.r, max( d.g, d.b ) );
	// Pixels in one metre at this depth.
	float pixels = 0.5 * uProjection[ 1 ][ 1 ] * uView.w / ( uProjection[ 3 ][ 3 ] == 1.0 ? 1.0 : z );
	if ( widest * 2.6457513 * pixels < 0.5 ) { outColor = vec4( light, z ); return; }
	// A colour that does not spread keeps to its nearest samples.
	d = max( d, vec3( widest * 1e-3 ) );
	float turn = 6.283185307179586 * ( bayer( ivec2( gl_FragCoord.xy ) ) + fract( automovieFilmSample[ 0 ] * ${(Math.SQRT2 - 1).toFixed(8)} ) );
	vec3 sum = vec3( 0.0 );
	vec3 total = vec3( 0.0 );
	float drawn = max( automovieFilmSample[ 1 ], 1.0 );
	int points = clamp( int( ceil( 256.0 / drawn ) ), 8, 64 );
	float part = ( automovieFilmSample[ 0 ] + 0.5 ) / drawn;
	for ( int i = 0; i < points; ++ i ) {
		float u = 1.0 - ( float( i ) + part ) / float( points );
		float g = 1.0 + 4.0 * u * ( 2.0 * u + sqrt( 1.0 + 4.0 * u * u ) );
		float n = pow( g, - 1.0 / 3.0 );
		float r = 3.0 * widest * log( ( 1.0 + g * n * n + n ) / ( 4.0 * u ) );
		float angle = float( i ) * 2.399963229728653 + turn;
		ivec2 at = centre + ivec2( round( r * pixels * vec2( cos( angle ), sin( angle ) ) ) );
		if ( ! scatters( at ) ) continue;
		float away = length( vec2( r, viewDepth( at ) - z ) );
		vec3 profile = ( exp( - away / d ) + exp( - away / ( 3.0 * d ) ) ) / ( d * away );
		float chance = ( exp( - r / widest ) + exp( - r / ( 3.0 * widest ) ) ) / ( widest * r );
		vec3 w = profile / chance;
		sum += w * texelFetch( tLight, at, 0 ).rgb;
		total += w;
	}
	outColor = vec4( mix( light, sum / max( total, vec3( 1e-20 ) ), step( vec3( 1e-20 ), total ) ), z );
}
`;
