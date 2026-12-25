import * as THREE from "three";

import { FLOW_DEPTH_RATIO } from "./FLOW_DEPTH_RATIO";

/**
 * The material that compares two seconds of a mesh and writes how far each
 * point moves in the picture: x to the right and y down in pixels, and one in
 * alpha where the flow is known.
 *
 * A triangle is drawn where the first second has it, and the clip positions of
 * both seconds are interpolated over it, so a point keeps its place on the
 * surface however the surface deforms. A pixel is taken only where the picture
 * of the first second shows this body at this depth. Equal positions go through
 * equal arithmetic, so a point that does not move gets exactly zero.
 *
 * The flow is unknown for a copy that the second does not have, for a point
 * that leaves the view and for one that the second hides. Hiding follows
 * Kubric's rule: of the four pixel centres around the moved point, the farthest
 * drawn depth is nearer than the point's own times {@link FLOW_DEPTH_RATIO}, or
 * none of them shows the point's body.
 *
 * @param single Whether the surface is drawn from one side only. Its flow is
 *   then unknown too where it turns that side away, which shows as a mirrored
 *   neighbourhood of the point.
 * @reference Kubric, commit 63243f347584f034020a022cbb6258b201940ed4 (Apache-2.0), challenges/point_tracking/dataset.py `estimate_occlusion_by_depth_and_segment`; https://github.com/google-research/kubric
 */
export function makeFlowMaterial(single: boolean): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    defines: single ? { FLOW_SINGLE: "" } : {},
    uniforms: {
      tNow: { value: null },
      tNext: { value: null },
      tBodyNow: { value: null },
      tBodyNext: { value: null },
      tRows: { value: null },
      uAwayNow: { value: new THREE.Vector4() },
      uAwayNext: { value: new THREE.Vector4() },
      uRaster: { value: new THREE.Vector2(1, 1) },
      uFloor: { value: -1 },
      uRatio: { value: FLOW_DEPTH_RATIO },
      uFlowFirst: { value: 0 },
      uFlowOffset: { value: 0 },
      uFlowVertices: { value: 0 },
      uFlowBody: { value: 0 },
    },
    vertexShader: `
      #include <common>
      #include <batching_pars_vertex>
      uniform highp sampler2D tNow;
      uniform highp sampler2D tNext;
      uniform highp sampler2D tRows;
      uniform int uFlowFirst;
      uniform int uFlowOffset;
      uniform int uFlowVertices;
      uniform float uFlowBody;
      varying vec4 vFlowNow;
      varying vec4 vFlowNext;
      varying float vFlowKnown;
      flat varying vec2 vFlowBody;
      vec4 flowTexel( highp sampler2D source, int at ) {
        int width = textureSize( source, 0 ).x;
        return texelFetch( source, ivec2( at % width, at / width ), 0 );
      }
      void main() {
        int one = 0;
        #ifdef USE_INSTANCING
          one = gl_InstanceID;
        #endif
        #ifdef USE_BATCHING
          one = int( getIndirectIndex( gl_DrawID ) );
        #endif
        vec4 row = flowTexel( tRows, uFlowFirst + one );
        vFlowNow = flowTexel( tNow, uFlowOffset + one * uFlowVertices + gl_VertexID );
        vFlowNext = row.x < 0.0 ? vec4( 0.0 ) : flowTexel( tNext, int( row.x ) + gl_VertexID );
        // A vertex that either second did not draw has no place there.
        vFlowKnown = vFlowNow.w == 0.0 || vFlowNext.w == 0.0 ? 0.0 : 1.0;
        vFlowBody = vec2( uFlowBody + float( one ), row.y );
        gl_Position = row.x < 0.0 ? vec4( 2.0, 2.0, 2.0, 1.0 ) : vFlowNow;
      }`,
    fragmentShader: `
      uniform highp sampler2D tBodyNow;
      uniform highp sampler2D tBodyNext;
      uniform vec4 uAwayNow;
      uniform vec4 uAwayNext;
      uniform vec2 uRaster;
      uniform float uFloor;
      uniform float uRatio;
      varying vec4 vFlowNow;
      varying vec4 vFlowNext;
      varying float vFlowKnown;
      flat varying vec2 vFlowBody;
      void main() {
        vec2 from = vFlowNow.xy / vFlowNow.w;
        vec2 to = vFlowNext.xy / vFlowNext.w;
        vec2 across = dFdx( to );
        vec2 up = dFdy( to );
        vec2 diff = to - from;
        vec2 dDiffX = dFdx( diff );
        vec2 dDiffY = dFdy( diff );
        if ( vFlowKnown < 0.999 ) discard;
        vec4 seen = texelFetch( tBodyNow, ivec2( gl_FragCoord.xy ), 0 );
        float drawn = abs( seen.x );
        float own = - dot( uAwayNow, vFlowNow );
        if ( seen.y != vFlowBody.x || drawn < own * uRatio || own < drawn * uRatio ) discard;

        // From here on the pixel is this point's, known or not.
        gl_FragColor = vec4( 0.0 );
        #ifdef FLOW_SINGLE
          if ( across.x * up.y - across.y * up.x <= 0.0 ) return;
        #endif
        vec4 next = vFlowNext;
        if (
          next.w <= 0.0 || abs( next.x ) > next.w || abs( next.y ) > next.w ||
          next.z < uFloor * next.w || next.z > next.w
        ) return;
        ivec2 low = ivec2( floor( ( to * 0.5 + 0.5 ) * uRaster - 0.5 ) );
        ivec2 last = ivec2( uRaster ) - 1;
        float farthest = 0.0;
        bool shown = false;
        for ( int i = 0; i < 4; ++ i ) {
          vec4 there = texelFetch( tBodyNext, clamp( low + ivec2( i % 2, i / 2 ), ivec2( 0 ), last ), 0 );
          farthest = max( farthest, there.x == 0.0 ? 1e30 : abs( there.x ) );
          shown = shown || there.y == vFlowBody.y;
        }
        if ( ! shown || farthest < - dot( uAwayNext, next ) * uRatio ) return;
        // Sub-pixel rasterizer vertex snapping shifts the barycentric sample
        // slightly off gl_FragCoord.xy; re-evaluate diff at the pixel centre
        // while keeping stationary surfaces bit-exact zero.
        vec2 shift = clamp( gl_FragCoord.xy - ( from * 0.5 + 0.5 ) * uRaster, vec2( - 0.5 ), vec2( 0.5 ) );
        vec2 moved = ( diff + dDiffX * shift.x + dDiffY * shift.y ) * 0.5 * uRaster;
        gl_FragColor = vec4( moved.x, - moved.y, 0.0, 1.0 );
      }`,
    side: THREE.DoubleSide,
    blending: THREE.NoBlending,
    toneMapped: false,
  });
}
