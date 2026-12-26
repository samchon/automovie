import { CARTOON_TONES } from "./CARTOON_TONES";
import { writeGlslFloat } from "./writeGlslFloat";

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
 * The edge of the key's cast shadow is averaged over a disc on the surface and cut
 * again at one half. The disc has the radius of the detail that the style keeps,
 * and spans at least three texels of the shadow map, which rounds the map's stairs.
 * It lies on the plane of the drawn normal, half its radius above the surface, so
 * that relief finer than the detail casts no shadow on its own surroundings.
 *
 * Sets `cartoonLevel` in irradiance, `cartoonFacing` as the cosine to the key,
 * `cartoonOpen` as the share of the key that arrives, `cartoonKey` as its
 * direction in view space and `cartoonRim` as a cosine.
 *
 * @reference [three.js](https://github.com/mrdoob/three.js): the light loops, their unrolling and the shadow reads
 * @reference [MToon](https://github.com/Santarh/MToon): ambient light as the mean of up and down
 * @param normal Expression of the unit normal in view space.
 * @param view Whether a view-dependent accent needs the projection's ray.
 */
export function cartoonLightGlsl(normal: string, view: boolean): string {
  return `
  vec3 cartoonNormal = normalize( ${normal} );
  vec3 cartoonKey = ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz;
  vec3 cartoonKeyColor = vec3( 0.0 );
  float cartoonOpen = 1.0, cartoonRim = 0.0, cartoonBest = 0.0;
  vec3 cartoonFill = vec3( 0.0 );
  {
    vec3 cartoonUp = cartoonKey;
    float cartoonDisc;
    float cartoonKept = automovieCartoonDetail * cartoonWidth() * ( automovieCartoonLine.z + automovieCartoonLine.w * vViewPosition.z );
    // The disc's plane, and the axes that span it, in the frame of the world.
    vec3 cartoonOut = ( vec4( cartoonNormal, 0.0 ) * viewMatrix ).xyz;
    vec3 cartoonAlong = normalize( abs( cartoonOut.y ) < 0.9 ? vec3( cartoonOut.z, 0.0, - cartoonOut.x ) : vec3( 0.0, cartoonOut.z, - cartoonOut.y ) );
    vec3 cartoonAside = cross( cartoonOut, cartoonAlong );
    IncidentLight cartoonLight;
    float cartoonWeight, cartoonSum;
    vec4 cartoonX, cartoonY, cartoonUpon;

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
      ${round("vSpotLightCoord[ i ]", "spotLightMatrix[ i ]", "spotShadowMap[ i ]", "spotLightShadows[ i ]")}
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
      ${round("vDirectionalShadowCoord[ i ]", "directionalShadowMatrix[ i ]", "directionalShadowMap[ i ]", "directionalLightShadows[ i ]")}
      #else
      ${take("1.0", "1.0")}
      #endif
    }
    #pragma unroll_loop_end
    #endif

    // The key lights by its own step below.
    cartoonFill = max( vec3( 0.0 ), cartoonFill - 0.5 * smoothstep( 0.0, ${SIDE}, cartoonKey.z ) * cartoonKeyColor );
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
  ${view ? "vec3 cartoonView = isOrthographic ? vec3( 0.0, 0.0, 1.0 ) : normalize( vViewPosition );" : ""}
  // Two thirds is the mean cosine over the disc a lit ball shows its light.
  vec3 cartoonLevel = cartoonFill + 0.6667 * cartoonKeyColor;`;
}

const SIDE: string = writeGlslFloat(CARTOON_TONES.side);

/** Weigh one light and take it as the key when it is the brightest so far. */
function take(factor: string, open: string): string {
  return `{
        cartoonWeight = ${factor} * dot( cartoonLight.color, vec3( 0.2126, 0.7152, 0.0722 ) );
        cartoonFill += 0.5 * smoothstep( 0.0, ${SIDE}, cartoonLight.direction.z ) * cartoonLight.color;
        if ( cartoonWeight > 0.0 ) cartoonRim = max( cartoonRim, smoothstep( 0.0, ${SIDE}, - cartoonLight.direction.z ) * dot( cartoonNormal, cartoonLight.direction ) );
        if ( cartoonWeight > cartoonBest ) {
          cartoonBest = cartoonWeight;
          cartoonKey = cartoonLight.direction;
          cartoonKeyColor = cartoonLight.color;
          cartoonOpen = ${open};
        }
      }`;
}

/** The same for a light with a flat shadow map, its shadow averaged on a disc. */
function round(
  coordinate: string,
  matrix: string,
  map: string,
  shadow: string,
): string {
  return `cartoonDisc = length( vec3( ${matrix}[ 0 ].x, ${matrix}[ 1 ].x, ${matrix}[ 2 ].x ) ) * ${shadow}.shadowMapSize.x / ${coordinate}.w;
      cartoonDisc = max( cartoonKept, ${writeGlslFloat(CARTOON_TONES.texels)} / max( cartoonDisc, 1e-6 ) );
      cartoonX = ${matrix} * vec4( cartoonDisc * cartoonAlong, 0.0 );
      cartoonY = ${matrix} * vec4( cartoonDisc * cartoonAside, 0.0 );
      cartoonUpon = ${coordinate} + ${matrix} * vec4( 0.5 * cartoonDisc * cartoonOut, 0.0 );
      cartoonSum = 13.0;
      if ( receiveShadow && 2.0 * dot( cartoonLight.color, vec3( 0.2126, 0.7152, 0.0722 ) ) > cartoonBest ) {
        cartoonSum = 0.0;
        for ( int k = 0; k < 13; k ++ ) {
          float a = float( k ) * 2.399963, r = sqrt( float( k ) / 12.0 );
          cartoonSum += getShadow( ${map}, ${shadow}.shadowMapSize, 1.0, ${shadow}.shadowBias, 0.0, cartoonUpon + r * ( cos( a ) * cartoonX + sin( a ) * cartoonY ) );
        }
      }
      ${take("2.0", "cartoonSum / 13.0")}`;
}
