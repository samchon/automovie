import * as THREE from "three";

import { createSurfaceVertexShader } from "../vertex-deformation/createSurfaceVertexShader";

/**
 * The material that writes what the outline is found from, as values and not as
 * colours.
 *
 * The first target holds the distance from the camera in metres, the number of
 * the body and the x and y of its facet's normal in camera space. The distance
 * is negative where that normal points away from the camera's axis, which a
 * wide view sees near its rim. The second target holds the shading normal, on
 * the facet's side.
 *
 * `uBody` is the number of the mesh. An instance or a batched object adds its
 * index to it, so `numberOutlineBodies` leaves room for them.
 *
 * `uCover` is the share of its pixels a see-through surface takes, spread
 * evenly over the picture, so that a count of pixels weighs it by what it hides.
 *
 * @reference J. Jimenez, "Next Generation Post Processing in Call of Duty: Advanced Warfare", SIGGRAPH 2014 course, interleaved gradient noise
 */
export function makeOutlineBodyMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    clipping: true,
    uniforms: { uBody: { value: 0 }, uCover: { value: 1 } },
    vertexShader: createSurfaceVertexShader(
      `
      uniform float uBody;
      varying vec3 vPlace;
      varying vec3 vTurn;
      flat varying float vBody;`,
      "",
      `
      #include <defaultnormal_vertex>
      vTurn = transformedNormal;
      vPlace = mvPosition.xyz;
      vBody = uBody;
      #ifdef USE_INSTANCING
        vBody += float( gl_InstanceID );
      #endif
      #ifdef USE_BATCHING
        vBody += getIndirectIndex( gl_DrawID );
      #endif`,
    ),
    fragmentShader: `
      layout( location = 1 ) out highp vec4 turnColor;
      uniform float uCover;
      varying vec3 vPlace;
      varying vec3 vTurn;
      flat varying float vBody;
      #include <clipping_planes_pars_fragment>
      void main() {
        #include <clipping_planes_fragment>
        if ( uCover < 1.0 ) {
          vec2 grain = gl_FragCoord.xy + 5.588238 * mod( vBody, 64.0 );
          if ( fract( 52.9829189 * fract( dot( grain, vec2( 0.06711056, 0.00583715 ) ) ) ) >= uCover ) discard;
        }
        vec3 face = normalize( cross( dFdx( vPlace ), dFdy( vPlace ) ) );
        vec3 turn = dot( vTurn, vTurn ) > 0.0 ? normalize( vTurn ) : face;
        if ( dot( turn, face ) < 0.0 ) turn = - turn;
        gl_FragColor = vec4( face.z < 0.0 ? vPlace.z : - vPlace.z, vBody, face.xy );
        turnColor = vec4( turn, 1.0 );
      }`,
  });
}
