/**
 * Light that a mass of thin round fibres throws to the eye from one lamp.
 *
 * `fibreScatter` gives radiance over the lamp's colour, times pi, and stands for the
 * diffuse and the mirrored light together. A fibre shows a narrow neutral glint, a wider
 * one in its own colour behind it, light that comes through it against the lamp, and the
 * light that the mass scatters on. All widen where the fibres disagree. Other fibres
 * leave a buried one a share of the light, given as `reached`.
 *
 * The source adds the light of its room to these. Here the surroundings of the scene give
 * it, and `fibreShelter` is the share of it that reaches a place, one on open fibres that
 * face the eye. `fibreShown` is what stays of a blended layer that looks away.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the light on its hair, with
 *   its constants, without its room and its shades of root and tip, and the fade of its far
 *   strips, which it takes back toward their tips
 */
export const FIBRE_GLSL: string = /* glsl */ `
uniform float fibreWidth;
uniform float fibreGloss;
uniform float fibreTilt;
uniform float fibreFar;
vec3 fibreAxis;
float fibreReached;
float fibreAgreement;

float fibreOuter( const in vec3 normal, const in vec3 toEye ) {
	return smoothstep( - 0.29, 0.62, dot( normal, toEye ) );
}

float fibreShown( const in vec3 normal, const in vec3 toEye ) {
	return mix( fibreFar, 1.0, smoothstep( - 0.52, 0.08, dot( normal, toEye ) ) );
}

float fibreShelter( const in vec3 normal, const in vec3 toEye ) {
	return ( 0.16 + 0.25 * fibreReached + 0.11 * fibreOuter( normal, toEye ) ) / 0.52;
}

vec3 fibreScatter( const in vec3 dye, const in vec3 normal, const in vec3 toEye, const in vec3 toLight ) {
	float l = clamp( dot( fibreAxis, toLight ), - 1.0, 1.0 );
	float v = clamp( dot( fibreAxis, toEye ), - 1.0, 1.0 );
	float cosL = sqrt( max( 0.0, 1.0 - l * l ) );
	float cosV = sqrt( max( 0.0, 1.0 - v * v ) );
	float azimuth = clamp( ( dot( toEye, toLight ) - v * l ) / max( 0.14, cosL * cosV ), - 1.0, 1.0 );
	float front = 0.5 + 0.5 * azimuth;
	float facing = clamp( 0.52 + 0.56 * dot( normal, toLight ), 0.07, 1.0 );
	float pale = smoothstep( 0.02, 0.55, dot( dye, vec3( 0.2126, 0.7152, 0.0722 ) ) );
	float light = mix( 0.55, 1.0, fibreReached );
	vec3 body = dye * ( cosL * light * 1.18 * facing ) +
		dye * sqrt( dye ) * ( ( 0.065 + 0.18 * ( 1.0 - fibreReached ) ) * ( 0.68 + 0.32 * cosL ) );
	float h = 0.5 * ( v + l );
	float width = fibreWidth + 0.16 * ( 1.0 - fibreAgreement );
	float near = ( h - fibreTilt ) / width;
	float back = ( h + 2.595 * fibreTilt ) / ( width + 0.095 );
	float through = h / ( width + 0.072 );
	float sheen = fibreGloss * light * cosL * ( 0.64 + 0.36 * fibreAgreement ) * ( 0.23 + 0.77 * facing );
	vec3 mirrored = 0.231 * exp2( - near * near ) * vec3( 1.0, 0.988, 0.966 ) + 0.285 * exp2( - back * back ) * sqrt( dye );
	float forward = ( 1.0 - front ) * ( 1.0 - front );
	float escape = mix( 0.11, 0.54, fibreReached ) * ( 1.0 - 0.68 * abs( dot( normal, toEye ) ) );
	vec3 passed = dye * ( ( 0.26 + 0.72 * exp2( - through * through ) ) * forward * escape * cosL * ( 0.68 + 0.45 * pale ) );
	return 0.86 * ( body * ( 1.0 - 0.29 * forward ) + passed + mirrored * ( ( 0.22 + 0.78 * front ) * sheen ) );
}`;
