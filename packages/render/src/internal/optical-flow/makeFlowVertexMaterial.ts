import * as THREE from "three";

import type { IVertexDeformation } from "../vertex-deformation/IVertexDeformation";
import { createSurfaceVertexShader } from "../vertex-deformation/createSurfaceVertexShader";
import { installVertexDeformations } from "../vertex-deformation/installVertexDeformations";

/**
 * The material that notes where each vertex of a mesh stands in clip space.
 *
 * The mesh is drawn as points. Its vertex program is the one every control
 * picture has, with the deformations bound to it, so a skin, a morph, a crowd's
 * step and a wind are followed without a copy of their arithmetic. Each vertex
 * then goes to its own texel and not to its place in the picture.
 */
export function makeFlowVertexMaterial(
  deformations: readonly IVertexDeformation[],
): THREE.ShaderMaterial {
  const material: THREE.ShaderMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uFlowSize: { value: new THREE.Vector2(1, 1) },
      uFlowOffset: { value: 0 },
      uFlowVertices: { value: 0 },
    },
    vertexShader: createSurfaceVertexShader(
      `
      uniform ivec2 uFlowSize;
      uniform int uFlowOffset;
      uniform int uFlowVertices;
      flat varying vec4 vFlowClip;`,
      "",
      `
      vFlowClip = gl_Position;
      int flowTexel = uFlowOffset + gl_VertexID;
      #ifdef USE_INSTANCING
        flowTexel += gl_InstanceID * uFlowVertices;
      #endif
      #ifdef USE_BATCHING
        flowTexel += int( getIndirectIndex( gl_DrawID ) ) * uFlowVertices;
      #endif
      vec2 flowPlace = vec2( flowTexel % uFlowSize.x, flowTexel / uFlowSize.x );
      gl_Position = vec4( ( flowPlace + 0.5 ) / vec2( uFlowSize ) * 2.0 - 1.0, 0.0, 1.0 );
      gl_PointSize = 1.0;`,
    ),
    fragmentShader: `
      flat varying vec4 vFlowClip;
      void main() {
        gl_FragColor = vFlowClip;
      }`,
    blending: THREE.NoBlending,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  installVertexDeformations(material, deformations);
  return material;
}
