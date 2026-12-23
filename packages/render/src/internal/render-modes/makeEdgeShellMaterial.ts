import * as THREE from "three";

import { createSurfaceVertexShader } from "../vertex-deformation/createSurfaceVertexShader";

/**
 * Inverted-hull shell material: extrude by edgeWidth along the normalized
 * model-space normal after native morph targets and then skinning, the beauty
 * pass's order, then apply instance/object and camera transforms. White back
 * faces exposed beyond the black fill form contours; subsequent scaling and
 * perspective determine their world and screen thickness. Both stages include
 * three's clipping chunks, so a clipping plane given to the material cuts the
 * shell as it cuts the fill.
 */
export function makeEdgeShellMaterial(edgeWidth: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    clipping: true,
    uniforms: { edgeWidth: { value: edgeWidth } },
    vertexShader: createSurfaceVertexShader(
      "uniform float edgeWidth;",
      "transformed += normalize(objectNormal) * edgeWidth;",
      "",
    ),
    fragmentShader: `
      #include <clipping_planes_pars_fragment>
      void main() {
        #include <clipping_planes_fragment>
        gl_FragColor = vec4(1.0, 1.0, 1.0, 1.0);
      }`,
  });
}
