import * as THREE from "three";

import { createSurfaceVertexShader } from "../vertex-deformation/createSurfaceVertexShader";

/**
 * A depth material normalized on a scene-stable metric range instead of the
 * camera's clip planes. It is the drawn surface's depth, not the rest pose's, and
 * a clipping plane given to the material cuts the pass as it cuts a built-in
 * material.
 */
export function makeNormalizedDepthMaterial(
  range: number,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    clipping: true,
    uniforms: { depthRange: { value: range } },
    vertexShader: createSurfaceVertexShader(
      "varying float vViewZ;",
      "",
      "vViewZ = -mvPosition.z;",
    ),
    fragmentShader: `
      uniform float depthRange;
      varying float vViewZ;
      #include <clipping_planes_pars_fragment>
      void main() {
        #include <clipping_planes_fragment>
        float gray = clamp(1.0 - vViewZ / depthRange, 0.0, 1.0);
        gl_FragColor = vec4(vec3(gray), 1.0);
      }`,
  });
}
