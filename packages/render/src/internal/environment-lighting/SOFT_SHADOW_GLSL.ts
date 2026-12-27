/** Share of a map within which casters are looked for around a surface point. */
const WIDEST: number = 0.125;

/** Tangent of the steepest surface, 80 degrees, that a wide search follows. */
const STEEPEST: number = 5.67;

/**
 * Shadow reads of three.js for plain depth maps, by the size of the source.
 *
 * A source of width `w` before a caster at depth `b` leaves on a surface at
 * depth `d` an edge of width `w (d - b) / b`; a source of angle `A` far away one
 * of `2 (d - b) tan(A / 2)`. In the coordinates of the map both are a constant of
 * the light times the difference of the two stored depths: perspective depth is
 * `a - f / d`, and one metre at depth `d` spans `k / d` of the map, so the first
 * is `w k (1 / b - 1 / d) = w k / f` times that difference. `softView` reads the
 * constant from the light's own matrix, so nothing else has to follow a light
 * that moves or changes its cone.
 *
 * The mean depth of the casters in the largest possible disc gives the width of
 * the disc that is then averaged. Its points lie on a spiral turned by a noise of
 * the pixel, and by another part of a turn in each sample of a frame. The part is
 * not that of the spiral, whose points would only change places. The samples share
 * the reads of the disc: one alone takes 32, and together they take 256 or 8 each,
 * whose mean differs from that of 32 each by less than a step of an 8 bit colour in
 * the root mean square. Each sample still searches with 16, because a thin caster
 * that a search misses is missing from the mean as well. A depth is
 * compared with the surface's own plane at the middle of its texel, so a slanted surface does not shade itself, up to 80 degrees. A
 * surface nearer to the source than the search reaches gets a narrower edge.
 *
 * `shadowRadius` below zero is the size of the source, `2 tan(A / 2)` for one far
 * away; above zero it is a blur in texels, as three.js uses it.
 *
 * @reference R. Fernando, "Percentage-Closer Soft Shadows", ACM SIGGRAPH 2005 Sketches: the search, the estimate and the filter
 * @reference J. R. Isidoro, "Shadow Mapping: GPU-based Tips and Techniques", GDC 2006: depths on the receiver's plane
 * @reference [three.js](https://github.com/mrdoob/three.js): the shadow reads these replace, their noise and spiral
 */
export const SOFT_SHADOW_GLSL: {
  /** State of the light being read, and what sets it. */
  readonly view: string;

  /** The read of a flat map. */
  readonly flat: string;

  /** The read of a cube. */
  readonly cube: string;
} = {
  view: `
	#if defined( SHADOWMAP_TYPE_BASIC )

		#define SOFT_SHADOWS

		uniform float automovieFilmSample[ 2 ];

		// A program without the uniform reads 0, as a picture of one.
		int softReads() {
			return clamp( int( ceil( 256.0 / max( automovieFilmSample[ 1 ], 1.0 ) ) ), 8, 32 );
		}

		float softTurn() {
			return PI2 * ( interleavedGradientNoise( gl_FragCoord.xy ) + fract( automovieFilmSample[ 0 ] * ${(Math.SQRT2 - 1).toFixed(8)} ) );
		}

		#if NUM_DIR_LIGHT_SHADOWS > 0
			uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		#if NUM_SPOT_LIGHT_SHADOWS > 0
			uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
		#endif

		// Width of the edge for a unit of depth, depth for a unit of the map on
		// the steepest surface, and depth for a unit of the map on this one.
		vec2 softSpread = vec2( 0.0 );
		vec2 softSteep = vec2( 0.0 );
		vec2 softSlope = vec2( 0.0 );
		float softTiles = 1.0;
		vec3 softNormal = vec3( 0.0 );
		vec3 softSunX = vec3( 0.0 );
		vec3 softSunY = vec3( 0.0 );

		float softDepth( float depth ) {
			#ifdef USE_REVERSED_DEPTH_BUFFER
				return 1.0 - depth;
			#else
				return depth;
			#endif
		}

		void softView( mat4 m, vec3 dx, vec3 dy, float w, float size ) {
			vec3 across = vec3( m[ 0 ][ 0 ], m[ 1 ][ 0 ], m[ 2 ][ 0 ] );
			vec3 up = vec3( m[ 0 ][ 1 ], m[ 1 ][ 1 ], m[ 2 ][ 1 ] );
			vec3 along = vec3( m[ 0 ][ 2 ], m[ 1 ][ 2 ], m[ 2 ][ 2 ] );
			vec3 ahead = vec3( m[ 0 ][ 3 ], m[ 1 ][ 3 ], m[ 2 ][ 3 ] );
			float straight = dot( ahead, ahead );
			vec2 scale;
			float fall;
			if ( straight < 1e-12 ) {
				scale = vec2( length( across ), length( up ) );
				fall = length( along );
				softSteep = fall / scale;
			} else {
				across -= ahead * ( dot( across, ahead ) / straight );
				up -= ahead * ( dot( up, ahead ) / straight );
				scale = vec2( length( across ), length( up ) ) / sqrt( straight );
				fall = abs( m[ 3 ][ 2 ] - m[ 3 ][ 3 ] * dot( along, ahead ) / straight );
				softSteep = fall / ( w * scale );
			}
			softSteep *= ${STEEPEST.toFixed(2)};
			softSpread = max( - size, 0.0 ) * scale / fall;
			float area = dx.x * dy.y - dx.y * dy.x;
			softSlope = abs( area ) > 1e-20 ? vec2( dx.z * dy.y - dx.y * dy.z, dx.x * dy.z - dx.z * dy.x ) / area : vec2( 0.0 );
			#ifdef USE_REVERSED_DEPTH_BUFFER
				softSlope = - softSlope;
			#endif
		}

		void softFlat( mat4 m, vec4 coordinate, float size ) {
			vec3 place = coordinate.xyz / coordinate.w;
			softTiles = 1.0;
			softView( m, dFdx( place ), dFdy( place ), coordinate.w, size );
		}

		void softSun( mat4 m, float size ) {
			// Four maps of one sun lie in a square.
			softTiles = 2.0;
			softView( m, mat3( m ) * softSunX, mat3( m ) * softSunY, 1.0, size );
		}

	#endif
`,
  flat: `
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {

			vec3 place = shadowCoord.xyz / shadowCoord.w;
			if ( place.x < 0.0 || place.x > 1.0 || place.y < 0.0 || place.y > 1.0 || place.z > 1.0 ) return 1.0;

			float depth = softDepth( place.z ) + shadowBias;
			vec2 texel = 1.0 / shadowMapSize;
			vec2 corner = min( floor( place.xy * softTiles ), softTiles - 1.0 ) / softTiles;
			vec2 least = corner + 0.5 * texel;
			vec2 most = corner + 1.0 / softTiles - 0.5 * texel;
			vec2 finest = texel * max( 1.0, shadowRadius );
			vec2 widest = max( finest, vec2( ${WIDEST} / softTiles ) );
			float phi = softTurn();

			vec2 disc = clamp( 0.5 * softSpread * depth, finest, widest );
			float gap = 0.0;
			float casters = 0.0;
			for ( int i = 0; i < 16; i ++ ) {
				vec2 at = clamp( place.xy + vogelDiskSample( i, 16, phi ) * disc, least, most );
				at = ( floor( at * shadowMapSize ) + 0.5 ) * texel;
				vec2 aside = at - place.xy;
				float limit = dot( softSteep, abs( aside ) );
				float over = depth + clamp( dot( softSlope, aside ), - limit, limit ) - softDepth( texture2D( shadowMap, at ).r );
				if ( over > 0.0 ) {
					gap += over;
					casters += 1.0;
				}
			}
			if ( casters == 0.0 ) return 1.0;

			disc = clamp( 0.5 * softSpread * gap / casters, finest, widest );
			float lit = 0.0;
			int reads = softReads();
			for ( int i = 0; i < reads; i ++ ) {
				vec2 at = clamp( place.xy + vogelDiskSample( i, reads, phi ) * disc, least, most );
				at = ( floor( at * shadowMapSize ) + 0.5 ) * texel;
				vec2 aside = at - place.xy;
				float limit = dot( softSteep, abs( aside ) );
				lit += step( depth + clamp( dot( softSlope, aside ), - limit, limit ), softDepth( texture2D( shadowMap, at ).r ) );
			}
			return mix( 1.0, lit / float( reads ), shadowIntensity );

		}
`,
  cube: `
	// Depth by which the surface lies behind what the cube holds beside \`toward\`.
	float softBehind( samplerCube shadowMap, float edge, vec3 lightToPosition, vec3 toward, vec2 aside, float bias, vec2 nearFar ) {

		vec3 side = normalize( abs( toward.x ) > abs( toward.z ) ? vec3( - toward.y, toward.x, 0.0 ) : vec3( 0.0, - toward.z, toward.y ) );
		vec3 q = toward + side * aside.x + cross( toward, side ) * aside.y;
		vec3 a = abs( q );
		q /= max( max( a.x, a.y ), a.z );
		// The middle of the texel on the face, whose axis has a component of 1.
		vec3 middle = ( floor( ( q * 0.5 + 0.5 ) * edge ) + 0.5 ) / edge * 2.0 - 1.0;
		q = mix( middle, sign( q ), step( 1.0 - 1e-6, abs( q ) ) );

		float reach = length( q );
		float level = length( lightToPosition ) / reach;
		float facing = dot( q, softNormal );
		float limit = ${STEEPEST.toFixed(2)} * length( q / reach - toward );
		float axial = facing == 0.0 ? level
			: clamp( dot( lightToPosition, softNormal ) / facing, level * max( 1.0 - limit, 0.01 ), level * ( 1.0 + limit ) );
		float depth = nearFar.y * ( axial - nearFar.x ) / ( axial * ( nearFar.y - nearFar.x ) ) + bias;
		return depth - softDepth( textureCube( shadowMap, q ).r );

	}

	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {

		vec3 lightToPosition = shadowCoord.xyz;
		vec3 a = abs( lightToPosition );
		float axial = max( max( a.x, a.y ), a.z );
		if ( axial > shadowCameraFar || axial < shadowCameraNear ) return 1.0;

		vec3 toward = normalize( lightToPosition );
		vec2 nearFar = vec2( shadowCameraNear, shadowCameraFar );
		float fall = shadowCameraFar * shadowCameraNear / ( shadowCameraFar - shadowCameraNear );
		float spread = 0.5 * max( - shadowRadius, 0.0 ) / fall;
		float finest = 2.0 / shadowMapSize.x * max( 1.0, shadowRadius );
		float widest = max( finest, ${2 * WIDEST} );
		float phi = softTurn();

		float disc = clamp( spread * ( shadowCameraFar * ( axial - shadowCameraNear ) / ( axial * ( shadowCameraFar - shadowCameraNear ) ) ), finest, widest );
		float gap = 0.0;
		float casters = 0.0;
		for ( int i = 0; i < 16; i ++ ) {
			float over = softBehind( shadowMap, shadowMapSize.x, lightToPosition, toward, vogelDiskSample( i, 16, phi ) * disc, shadowBias, nearFar );
			if ( over > 0.0 ) {
				gap += over;
				casters += 1.0;
			}
		}
		if ( casters == 0.0 ) return 1.0;

		disc = clamp( spread * gap / casters, finest, widest );
		float lit = 0.0;
		int reads = softReads();
		for ( int i = 0; i < reads; i ++ )
			lit += step( softBehind( shadowMap, shadowMapSize.x, lightToPosition, toward, vogelDiskSample( i, reads, phi ) * disc, shadowBias, nearFar ), 0.0 );
		return mix( 1.0, lit / float( reads ), shadowIntensity );

	}
`,
};
