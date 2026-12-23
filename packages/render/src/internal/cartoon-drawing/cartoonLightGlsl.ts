/**
 * Gather a cartoon's light at a fragment from every light three.js binds.
 *
 * One light, the key, draws the edge between light and shadow: two edges from
 * two lamps would cut a face into patches. It is the brightest at the fragment,
 * and one that casts shadows counts twice, so a lamp behind the subject does not
 * take over when the camera moves. The other lights only raise the level where
 * they shine from the camera's side, by the half that a surface turned at random
 * takes, and draw the rim where they shine from behind. Ambient light is its mean
 * over all directions, so it shades nothing.
 *
 * The edge of the key's cast shadow is averaged over a disc on the surface, 5 mm
 * or 1.5 pixels in radius, and cut again at one half, which rounds the steps of
 * the shadow map. The disc follows the surface through the screen derivatives of
 * the shadow coordinate.
 *
 * Sets `cartoonLevel` in irradiance, `cartoonFacing` as the cosine to the key,
 * `cartoonOpen` as the share of the key that arrives, `cartoonKey` as its
 * direction in view space and `cartoonRim` as a cosine.
 *
 * @reference three.js r187 (MIT), src/renderers/shaders/ShaderChunk/lights_fragment_begin.glsl.js: the light loops, their unrolling and the shadow reads; https://github.com/mrdoob/three.js
 * @reference MToon 42b0316 (MIT), MToon/Resources/Shaders/MToonCore.cginc: ambient light as the mean of up and down; https://github.com/Santarh/MToon
 * @param normal Expression of the unit normal in view space.
 */
export function cartoonLightGlsl(normal: string): string {
  return `
  vec3 cartoonNormal = normalize( ${normal} );
  vec3 cartoonKey = ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz;
  vec3 cartoonKeyColor = vec3( 0.0 );
  float cartoonOpen = 1.0, cartoonRim = 0.0, cartoonBest = 0.0;
  vec3 cartoonFill = vec3( 0.0 );
  {
    vec3 cartoonUp = cartoonKey;
    float cartoonPixel = max( 1e-7, 0.7071 * length( vec4( dFdx( vViewPosition.xy ), dFdy( vViewPosition.xy ) ) ) );
    float cartoonDisc = max( 0.005 / cartoonPixel, 1.5 );
    IncidentLight cartoonLight;
    float cartoonWeight, cartoonSum;
    vec4 cartoonX, cartoonY;

    #if NUM_POINT_LIGHTS > 0
    #pragma unroll_loop_start
    for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
      getPointLightInfo( pointLights[ i ], - vViewPosition, cartoonLight );
      #if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
      ${take("2.0", "( receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLightShadows[ i ].shadowMapSize, 1.0, pointLightShadows[ i ].shadowBias, pointLightShadows[ i ].shadowRadius, vPointShadowCoord[ i ], pointLightShadows[ i ].shadowCameraNear, pointLightShadows[ i ].shadowCameraFar ) : 1.0 )")}
      #else
      ${take("1.0", "1.0")}
      #endif
    }
    #pragma unroll_loop_end
    #endif

    #if NUM_SPOT_LIGHTS > 0
    #pragma unroll_loop_start
    for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
      getSpotLightInfo( spotLights[ i ], - vViewPosition, cartoonLight );
      #if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
      ${round("vSpotLightCoord[ i ]", "spotShadowMap[ i ]", "spotLightShadows[ i ]")}
      #else
      ${take("1.0", "1.0")}
      #endif
    }
    #pragma unroll_loop_end
    #endif

    #if NUM_SUN_LIGHTS > 0
    #pragma unroll_loop_start
    for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
      getSunLightInfo( sunLights[ i ], cartoonLight );
      #if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
      ${take("2.0", "( receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLightShadows[ i ], UNROLLED_LOOP_INDEX ) : 1.0 )")}
      #else
      ${take("1.0", "1.0")}
      #endif
    }
    #pragma unroll_loop_end
    #endif

    #if NUM_DIR_LIGHTS > 0
    #pragma unroll_loop_start
    for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
      getDirectionalLightInfo( directionalLights[ i ], cartoonLight );
      #if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
      ${round("vDirectionalShadowCoord[ i ]", "directionalShadowMap[ i ]", "directionalLightShadows[ i ]")}
      #else
      ${take("1.0", "1.0")}
      #endif
    }
    #pragma unroll_loop_end
    #endif

    // The key lights by its own step below.
    cartoonFill = max( vec3( 0.0 ), cartoonFill - 0.5 * smoothstep( 0.0, 0.3, cartoonKey.z ) * cartoonKeyColor );
    cartoonFill += ambientLightColor;
    #if NUM_HEMI_LIGHTS > 0
    #pragma unroll_loop_start
    for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
      cartoonFill += 0.5 * ( hemisphereLights[ i ].skyColor + hemisphereLights[ i ].groundColor );
    }
    #pragma unroll_loop_end
    #endif
    #if defined( STANDARD ) && defined( USE_ENVMAP )
    cartoonFill += 0.5 * ( getIBLIrradiance( cartoonUp ) + getIBLIrradiance( - cartoonUp ) );
    #endif
  }
  float cartoonFacing = dot( cartoonNormal, cartoonKey );
  // Two thirds is the mean cosine over the disc a lit ball shows its light.
  vec3 cartoonLevel = cartoonFill + 0.6667 * cartoonKeyColor;`;
}

/** Weigh one light and take it as the key when it is the brightest so far. */
function take(factor: string, open: string): string {
  return `{
        cartoonWeight = ${factor} * dot( cartoonLight.color, vec3( 0.2126, 0.7152, 0.0722 ) );
        cartoonFill += 0.5 * smoothstep( 0.0, 0.3, cartoonLight.direction.z ) * cartoonLight.color;
        if ( cartoonWeight > 0.0 ) cartoonRim = max( cartoonRim, smoothstep( 0.0, 0.3, - cartoonLight.direction.z ) * dot( cartoonNormal, cartoonLight.direction ) );
        if ( cartoonWeight > cartoonBest ) {
          cartoonBest = cartoonWeight;
          cartoonKey = cartoonLight.direction;
          cartoonKeyColor = cartoonLight.color;
          cartoonOpen = ${open};
        }
      }`;
}

/** The same for a light with a flat shadow map, its shadow averaged on a disc. */
function round(coordinate: string, map: string, shadow: string): string {
  return `cartoonX = cartoonDisc * dFdx( ${coordinate} );
      cartoonY = cartoonDisc * dFdy( ${coordinate} );
      cartoonSum = 13.0;
      if ( receiveShadow && 2.0 * dot( cartoonLight.color, vec3( 0.2126, 0.7152, 0.0722 ) ) > cartoonBest ) {
        cartoonSum = 0.0;
        for ( int k = 0; k < 13; k ++ ) {
          float a = float( k ) * 2.399963, r = sqrt( float( k ) / 12.0 );
          cartoonSum += getShadow( ${map}, ${shadow}.shadowMapSize, 1.0, ${shadow}.shadowBias, ${shadow}.shadowRadius, ${coordinate} + r * ( cos( a ) * cartoonX + sin( a ) * cartoonY ) );
        }
      }
      ${take("2.0", "cartoonSum / 13.0")}`;
}
