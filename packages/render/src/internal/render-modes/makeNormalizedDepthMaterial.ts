import type { IAutoMovieDepthRange } from "@automovie/interface";
import * as THREE from "three";

import { createSurfaceVertexShader } from "../vertex-deformation/createSurfaceVertexShader";
import type { IDepthGrey } from "./IDepthGrey";
import { fitDepthRange } from "./fitDepthRange";
import { readDepthGrey } from "./readDepthGrey";

/**
 * A depth material normalized on a metric range, whose ends the range leaves at
 * 0 come from the camera of each draw. It is the drawn surface's depth, not the
 * rest pose's, and a clipping plane given to the material cuts the pass as it
 * cuts a built-in material.
 */
export function makeNormalizedDepthMaterial(
  range: IAutoMovieDepthRange,
): THREE.ShaderMaterial {
  const material: THREE.ShaderMaterial = new THREE.ShaderMaterial({
    clipping: true,
    uniforms: {
      depthInverse: { value: range.law === "inverse" },
      depthScale: { value: 0 },
      depthOffset: { value: 1 },
    },
    vertexShader: createSurfaceVertexShader(
      "varying float vViewZ;",
      "",
      "vViewZ = -mvPosition.z;",
    ),
    fragmentShader: `
      uniform bool depthInverse;
      uniform float depthScale;
      uniform float depthOffset;
      varying float vViewZ;
      #include <clipping_planes_pars_fragment>
      void main() {
        #include <clipping_planes_fragment>
        float quantity = depthInverse ? 1.0 / vViewZ : vViewZ;
        float gray = clamp(depthOffset + depthScale * quantity, 0.0, 1.0);
        gl_FragColor = vec4(vec3(gray), 1.0);
      }`,
  });
  material.onBeforeRender = (_renderer, _scene, camera): void => {
    const { scale, offset }: IDepthGrey = readDepthGrey(fitDepthRange(range, camera));
    material.uniforms.depthScale!.value = scale;
    material.uniforms.depthOffset!.value = offset;
    material.uniformsNeedUpdate = true;
  };
  return material;
}
