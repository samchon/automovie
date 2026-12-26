import { PANEL_OF_CASTER_GLSL } from "../environment-lighting/PANEL_OF_CASTER_GLSL";

/**
 * Light that enters a body on the side of a lamp and leaves it on the other.
 *
 * What passes a slab of thickness `t` is the diffusion profile summed over the
 * plane at that depth, `(exp(-t / d) + 3 exp(-t / (3 d))) / 4`. The profile's
 * deviation along one axis is `sqrt(7) d`, so the material's radius gives `d`.
 *
 * A plain depth map (`soft`) holds the nearest surface to the lamp, and a
 * variance map (`vsm`) holds its filtered mean depth in `.r`; either gives the
 * distance to the drawn point as the thickness, so another body in between lets
 * nothing pass. A lamp behind a hardware comparison map (`pcf`), a point light
 * under `vsm` (which carries no cube map), a lamp without a shadow map, and the
 * light of the surroundings pass by the thickness that the material declares.
 *
 * @reference P. Christensen, B. Burley, "Approximate Reflectance Profiles for Efficient Subsurface Scattering", Pixar Technical Memo 15-04, 2015: the profile
 * @reference J. Jimenez, D. Whelan, V. Sundstedt, D. Gutierrez, "Real-Time Realistic Skin Translucency", IEEE CG&A 30(4), 2010: the thickness from the shadow map and the light on the far side
 */
export const SUBSURFACE_THROUGH_GLSL: {
  /** What stands before the main function, after `subsurfaceRadius`. */
  readonly functions: string;

  /** Adds the light to the diffuse sums, after all other light is in them. */
  readonly sum: string;
} = {
  functions: `
uniform float subsurfaceThickness;
#ifdef USE_SUBSURFACE_THICKNESSMAP
	uniform sampler2D subsurfaceThicknessMap;
	varying vec2 vSubsurfaceThicknessUv;
#endif

vec3 subsurfacePass( float path ) {
	vec3 d = max( subsurfaceRadius, vec3( 1e-7 ) ) / ${Math.sqrt(7).toFixed(7)};
	return step( vec3( 1e-7 ), subsurfaceRadius ) * ( 0.25 * exp( - path / d ) + 0.75 * exp( - path / ( 3.0 * d ) ) );
}

vec3 subsurfaceDeclared() {
	float thickness = subsurfaceThickness;
	#ifdef USE_SUBSURFACE_THICKNESSMAP
		thickness *= texture2D( subsurfaceThicknessMap, vSubsurfaceThicknessUv ).g;
	#endif
	return subsurfaceThickness > 0.0 ? subsurfacePass( thickness ) : vec3( 0.0 );
}

float subsurfaceDepth( float depth ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return 1.0 - depth;
	#else
		return depth;
	#endif
}

#if defined( USE_SHADOWMAP ) && defined( SOFT_SHADOWS )

	// \`away\` is the distance to the lamp, which only a cone's map needs.
	vec3 subsurfaceThroughFlat( sampler2D shadowMap, mat4 m, vec2 shadowMapSize, vec4 coordinate, float away ) {
		vec3 place = coordinate.xyz / coordinate.w;
		if ( place.x < 0.0 || place.x > 1.0 || place.y < 0.0 || place.y > 1.0 || place.z > 1.0 ) return subsurfaceDeclared();
		vec3 along = vec3( m[ 0 ][ 2 ], m[ 1 ][ 2 ], m[ 2 ][ 2 ] );
		vec3 ahead = vec3( m[ 0 ][ 3 ], m[ 1 ][ 3 ], m[ 2 ][ 3 ] );
		float straight = dot( ahead, ahead );
		bool parallel = straight < 1e-12;
		float fall = parallel ? length( along ) : abs( m[ 3 ][ 2 ] - m[ 3 ][ 3 ] * dot( along, ahead ) / straight );
		float here = softDepth( place.z );
		float turn = softTurn();
		vec3 sum = vec3( 0.0 );
		for ( int k = 0; k < 8; k ++ ) {
			float there = softDepth( texture2D( shadowMap, place.xy + vogelDiskSample( k, 8, turn ) * 1.5 / shadowMapSize ).r );
			float gap = max( here - there, 0.0 ) / fall;
			// Depth in a cone is \`a - f / w\` at the distance w along its axis.
			sum += there >= 1.0 ? subsurfaceDeclared()
				: subsurfacePass( parallel ? gap : away * ( 1.0 - 1.0 / ( 1.0 + gap * coordinate.w ) ) );
		}
		return sum / 8.0;
	}

	vec3 subsurfaceThroughCube( samplerCube shadowMap, float edge, vec3 lightToPosition, float near, float far ) {
		vec3 a = abs( lightToPosition );
		float axial = max( max( a.x, a.y ), a.z );
		if ( axial > far || axial < near ) return subsurfaceDeclared();
		vec3 toward = normalize( lightToPosition );
		vec3 side = normalize( a.x > a.z ? vec3( - toward.y, toward.x, 0.0 ) : vec3( 0.0, - toward.z, toward.y ) );
		float turn = softTurn();
		vec3 sum = vec3( 0.0 );
		for ( int k = 0; k < 8; k ++ ) {
			// A texel spans 2 / edge at the unit distance.
			vec2 aside = vogelDiskSample( k, 8, turn ) * 3.0 / edge;
			vec3 q = toward + side * aside.x + cross( toward, side ) * aside.y;
			float there = softDepth( textureCube( shadowMap, q ).r );
			a = abs( q );
			float level = near * far / ( far - there * ( far - near ) );
			sum += there >= 1.0 ? subsurfaceDeclared()
				: subsurfacePass( max( length( lightToPosition ) - level * length( q ) / max( max( a.x, a.y ), a.z ), 0.0 ) );
		}
		return sum / 8.0;
	}

#elif defined( USE_SHADOWMAP ) && defined( SHADOWMAP_TYPE_VSM )

	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	#endif

	// A VSM map holds the filtered mean depth in \`.r\`, which gives the thickness directly.
	vec3 subsurfaceThroughVsm( sampler2D shadowMap, mat4 m, vec4 coordinate, float away ) {
		vec3 place = coordinate.xyz / coordinate.w;
		if ( place.x < 0.0 || place.x > 1.0 || place.y < 0.0 || place.y > 1.0 || place.z > 1.0 ) return subsurfaceDeclared();
		float there = subsurfaceDepth( texture2D( shadowMap, place.xy ).r );
		if ( there >= 1.0 ) return subsurfaceDeclared();
		vec3 along = vec3( m[ 0 ][ 2 ], m[ 1 ][ 2 ], m[ 2 ][ 2 ] );
		vec3 ahead = vec3( m[ 0 ][ 3 ], m[ 1 ][ 3 ], m[ 2 ][ 3 ] );
		float straight = dot( ahead, ahead );
		bool parallel = straight < 1e-12;
		float fall = parallel ? length( along ) : abs( m[ 3 ][ 2 ] - m[ 3 ][ 3 ] * dot( along, ahead ) / straight );
		float gap = max( subsurfaceDepth( place.z ) - there, 0.0 ) / fall;
		// Depth in a cone is \`a - f / w\` at the distance w along its axis.
		return subsurfacePass( parallel ? gap : away * ( 1.0 - 1.0 / ( 1.0 + gap * coordinate.w ) ) );
	}

#endif
`,
  sum: `
{
	IncidentLight subsurfaceLamp;
	vec3 subsurfaceShare;
	vec3 subsurfaceBehind = vec3( 0.0 );

	#if NUM_POINT_LIGHTS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		getPointLightInfo( pointLights[ i ], geometryPosition, subsurfaceLamp );
		if ( subsurfaceLamp.visible && dot( subsurfaceLamp.direction, geometryNormal ) < 0.0 ) {
			#if ! defined( USE_SHADOWMAP ) || ( UNROLLED_LOOP_INDEX >= NUM_POINT_LIGHT_SHADOWS )
				subsurfaceShare = subsurfaceDeclared();
			#elif defined( SOFT_SHADOWS )
				subsurfaceShare = subsurfaceThroughCube( pointShadowMap[ i ], pointLightShadows[ i ].shadowMapSize.x, vPointShadowCoord[ i ].xyz, pointLightShadows[ i ].shadowCameraNear, pointLightShadows[ i ].shadowCameraFar );
			#else
				subsurfaceShare = subsurfaceDeclared();
			#endif
			subsurfaceBehind -= dot( subsurfaceLamp.direction, geometryNormal ) * subsurfaceLamp.color * subsurfaceShare;
		}
	}
	#pragma unroll_loop_end
	#endif

	#if NUM_SPOT_LIGHTS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		getSpotLightInfo( spotLights[ i ], geometryPosition, subsurfaceLamp );
		if ( subsurfaceLamp.visible && dot( subsurfaceLamp.direction, geometryNormal ) < 0.0 ) {
			#if ! defined( USE_SHADOWMAP ) || ( UNROLLED_LOOP_INDEX >= NUM_SPOT_LIGHT_SHADOWS )
				subsurfaceShare = subsurfaceDeclared();
			#elif defined( SOFT_SHADOWS )
				subsurfaceShare = subsurfaceThroughFlat( spotShadowMap[ i ], spotLightMatrix[ i ], spotLightShadows[ i ].shadowMapSize, vSpotLightCoord[ i ], distance( spotLights[ i ].position, geometryPosition ) );
			#elif defined( SHADOWMAP_TYPE_VSM )
				subsurfaceShare = subsurfaceThroughVsm( spotShadowMap[ i ], spotLightMatrix[ i ], vSpotLightCoord[ i ], distance( spotLights[ i ].position, geometryPosition ) );
			#else
				subsurfaceShare = subsurfaceDeclared();
			#endif
			subsurfaceBehind -= dot( subsurfaceLamp.direction, geometryNormal ) * subsurfaceLamp.color * subsurfaceShare;
		}
	}
	#pragma unroll_loop_end
	#endif

	#if NUM_DIR_LIGHTS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		getDirectionalLightInfo( directionalLights[ i ], subsurfaceLamp );
		if ( dot( subsurfaceLamp.direction, geometryNormal ) < 0.0 ) {
			#if ! defined( USE_SHADOWMAP ) || ( UNROLLED_LOOP_INDEX >= NUM_DIR_LIGHT_SHADOWS )
				subsurfaceShare = subsurfaceDeclared();
			#elif defined( SOFT_SHADOWS )
				subsurfaceShare = subsurfaceThroughFlat( directionalShadowMap[ i ], directionalShadowMatrix[ i ], directionalLightShadows[ i ].shadowMapSize, vDirectionalShadowCoord[ i ], 0.0 );
			#elif defined( SHADOWMAP_TYPE_VSM )
				subsurfaceShare = subsurfaceThroughVsm( directionalShadowMap[ i ], directionalShadowMatrix[ i ], vDirectionalShadowCoord[ i ], 0.0 );
			#else
				subsurfaceShare = subsurfaceDeclared();
			#endif
			subsurfaceBehind -= dot( subsurfaceLamp.direction, geometryNormal ) * subsurfaceLamp.color * subsurfaceShare;
		}
	}
	#pragma unroll_loop_end
	#endif

	#if NUM_RECT_AREA_LIGHTS > 0
	vec3 subsurfacePanel[ NUM_RECT_AREA_LIGHTS ];
	for ( int k = 0; k < NUM_RECT_AREA_LIGHTS; k ++ ) subsurfacePanel[ k ] = subsurfaceDeclared();
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	// A black point light on a panel is its caster.
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		if ( pointLights[ i ].color == vec3( 0.0 ) ) {
			#ifdef SOFT_SHADOWS
				subsurfaceShare = subsurfaceThroughCube( pointShadowMap[ i ], pointLightShadows[ i ].shadowMapSize.x, vPointShadowCoord[ i ].xyz, pointLightShadows[ i ].shadowCameraNear, pointLightShadows[ i ].shadowCameraFar );
			#else
				subsurfaceShare = subsurfaceDeclared();
			#endif
			for ( int k = 0; k < NUM_RECT_AREA_LIGHTS; k ++ )
				if ( ${PANEL_OF_CASTER_GLSL} ) subsurfacePanel[ k ] = subsurfaceShare;
		}
	}
	#pragma unroll_loop_end
	#endif
	for ( int k = 0; k < NUM_RECT_AREA_LIGHTS; k ++ ) {
		vec3 centre = rectAreaLights[ k ].position;
		vec3 across = rectAreaLights[ k ].halfWidth;
		vec3 up = rectAreaLights[ k ].halfHeight;
		vec3 corners[ 4 ];
		corners[ 0 ] = centre + across - up;
		corners[ 1 ] = centre - across - up;
		corners[ 2 ] = centre - across + up;
		corners[ 3 ] = centre + across + up;
		// The share of the panel in the half space behind is a radiance already.
		reflectedLight.directDiffuse += rectAreaLights[ k ].color * material.diffuseContribution * subsurfacePanel[ k ]
			* LTC_Evaluate( - geometryNormal, geometryViewDir, geometryPosition, mat3( 1.0 ), corners );
	}
	#endif

	reflectedLight.directDiffuse += subsurfaceBehind * BRDF_Lambert( material.diffuseContribution );

	if ( subsurfaceThickness > 0.0 ) {
		vec3 around = getAmbientLightIrradiance( ambientLightColor );
		#if defined( USE_LIGHT_PROBES )
			around += getLightProbeIrradiance( lightProbe, - geometryNormal );
		#endif
		#if NUM_HEMI_LIGHTS > 0
			for ( int k = 0; k < NUM_HEMI_LIGHTS; k ++ ) around += getHemisphereLightIrradiance( hemisphereLights[ k ], - geometryNormal );
		#endif
		#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
			around += getIBLIrradiance( - geometryNormal );
		#endif
		reflectedLight.indirectDiffuse += around * BRDF_Lambert( material.diffuseContribution ) * subsurfaceDeclared();
	}
}
`,
};
