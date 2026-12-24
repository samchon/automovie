import * as THREE from "three";

import { createSurfaceVertexShader } from "../vertex-deformation/createSurfaceVertexShader";

/**
 * A depth material writing the reciprocal of camera-space distance, the
 * disparity quantity a relative-inverse depth frame normalizes. It is
 * the drawn surface's distance, not the rest pose's, and a clipping plane given
 * to the material cuts the pass as it cuts a built-in material.
 *
 * The value is positive for every fragment in front of the camera, so a
 * cleared zero pixel reads as infinitely far and needs no coverage mask. The
 * pass composits through a float target; the reciprocal is never quantized to
 * eight bits. Alpha is the `readable` uniform, one unless a reader that
 * follows surfaces on the CPU marks the mesh as one it cannot reproduce.
 */
export function makeInverseDepthMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    clipping: true,
    uniforms: { readable: { value: 1 } },
    vertexShader: createSurfaceVertexShader(
      "varying float vViewZ;",
      "",
      "vViewZ = -mvPosition.z;",
    ),
    fragmentShader: `
      uniform float readable;
      varying float vViewZ;
      #include <clipping_planes_pars_fragment>
      void main() {
        #include <clipping_planes_fragment>
        float inverse = 1.0 / max(vViewZ, 1e-6);
        gl_FragColor = vec4(vec3(inverse), readable);
      }`,
  });
}
