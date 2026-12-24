/**
 * Light that a layer of thin round fibres throws to the eye.
 *
 * A fibre answers in three ways: off its near side, through it, and back from its far
 * side. Along the fibre each way is a lobe about the cone of mirror directions, moved by
 * the scales. Around it a ray that enters `h` radii beside the axis leaves at the angle
 * `2 p asin(h / n') - 2 asin(h) + p pi` after `p` ways through, which the rough surface
 * spreads. Both sums run over the whole breadth of the fibre, so no fitted curve stands
 * for them.
 *
 * `fibreScatter` gives radiance over irradiance across the light. The caller sets the
 * unit direction of the fibres from root to tip in view space.
 *
 * @reference [Marschner et al. 2003](https://doi.org/10.1145/882262.882345): the three ways, their spreads and shifts, and the bent index
 * @reference [d'Eon et al. 2011](https://doi.org/10.1111/j.1467-8659.2011.01976.x): the lobe along the fibre and the losses of each way
 * @reference [Chiang et al. 2016](https://doi.org/10.1111/cgf.12830): the logistic spread around the fibre
 */
export const FIBRE_GLSL: string = /* glsl */ `
#define FIBRE_RAYS 16
uniform vec3 fibreAbsorption;
uniform vec2 fibreSpread;
uniform float fibreTilt;
uniform float fibreIndex;
vec3 fibreAxis;
float fibreShare;

float fibreLogBessel( float x ) {
	if ( x > 12.0 ) return x - 0.5 * log( PI2 * x ) + log( 1.0 + 0.125 / x );
	float term = 1.0;
	float sum = 1.0;
	for ( int i = 1; i < 14; i ++ ) {
		term *= 0.25 * x * x / float( i * i );
		sum += term;
	}
	return log( sum );
}

// Lobe about the cone at an angle, whose integral over the sphere is one for a circle of directions.
float fibreAlong( float cone, float sinO, float cosO, float deviation ) {
	float v = deviation * deviation;
	return exp( fibreLogBessel( max( 0.0, cos( cone ) ) * cosO / v ) + ( sin( cone ) * sinO - 1.0 ) / v ) /
		( v * ( 1.0 - exp( - 2.0 / v ) ) );
}

float fibreAround( float angle, float s ) {
	float turn = abs( mod( angle + PI, PI2 ) - PI );
	float e = exp( - turn / s );
	return e / ( s * ( 1.0 + e ) * ( 1.0 + e ) * tanh( 0.5 * PI / s ) );
}

float fibreFresnel( float cosine ) {
	float f0 = pow2( ( fibreIndex - 1.0 ) / ( fibreIndex + 1.0 ) );
	return f0 + ( 1.0 - f0 ) * pow( 1.0 - saturate( cosine ), 5.0 );
}

vec3 fibreScatter( const in vec3 toLight, const in vec3 toEye ) {
	float sinI = clamp( dot( toLight, fibreAxis ), - 0.999, 0.999 );
	float sinO = clamp( dot( toEye, fibreAxis ), - 0.999, 0.999 );
	float cosI = sqrt( 1.0 - sinI * sinI );
	float cosO = sqrt( 1.0 - sinO * sinO );
	float phi = acos( clamp( ( dot( toLight, toEye ) - sinI * sinO ) / ( cosI * cosO ), - 1.0, 1.0 ) );
	float thetaI = asin( sinI );
	float thetaD = 0.5 * ( asin( sinO ) - thetaI );
	float cosD = cos( thetaD );
	float sinT = sin( thetaD ) / fibreIndex;
	float cosT = sqrt( 1.0 - sinT * sinT );
	float bent = fibreIndex * cosT / cosD;
	// The deviation is counted over half the sum of the two angles.
	float along = 2.0 * fibreSpread.x;
	float s = fibreSpread.y * sqrt( 3.0 ) * RECIPROCAL_PI;

	float half_ = cos( 0.5 * phi );
	vec3 light = vec3( 0.25 * half_ * fibreFresnel( cosD * half_ ) *
		fibreAlong( - 2.0 * fibreTilt - thetaI, sinO, cosO, along ) );
	vec3 through = vec3( 0.0 );
	vec3 back = vec3( 0.0 );
	for ( int i = 0; i < FIBRE_RAYS; i ++ ) {
		float enter = PI * ( ( float( i ) + 0.5 ) / float( FIBRE_RAYS ) - 0.5 );
		float inside = asin( sin( enter ) / bent );
		float mirrored = fibreFresnel( cosD * cos( enter ) );
		vec3 left = exp( - fibreAbsorption * ( 2.0 * cos( inside ) / cosT ) );
		vec3 share = ( 0.5 * cos( enter ) * PI / float( FIBRE_RAYS ) * pow2( 1.0 - mirrored ) ) * left;
		float bend = 2.0 * inside - 2.0 * enter;
		through += share * fibreAround( phi - bend - PI, s );
		back += share * left * ( mirrored * fibreAround( phi - bend - 2.0 * inside, s ) );
	}
	light += through * fibreAlong( fibreTilt - thetaI, sinO, cosO, 0.5 * along );
	light += back * fibreAlong( 3.0 * fibreTilt - thetaI, sinO, cosO, 2.0 * along );
	return light * cosI;
}`;
