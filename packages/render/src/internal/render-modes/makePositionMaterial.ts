import * as THREE from "three";

import { createSurfaceVertexShader } from "../vertex-deformation/createSurfaceVertexShader";

/**
 * A material whose red, green and blue are the drawn surface's world x, y and
 * z, each repeating from zero to one every `period` metres. It is the posed
 * surface's position, not the rest pose's, and a clipping plane given to the
 * material cuts the pass as it cuts a built-in material.
 *
 * @reference three.js r187, src/renderers/shaders/ShaderChunk/worldpos_vertex.glsl.js; https://github.com/mrdoob/three.js
 */
export function makePositionMaterial(period: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    clipping: true,
    uniforms: { period: { value: period } },
    vertexShader: createSurfaceVertexShader(
      "varying vec3 vWorldPlace;",
      "",
      `
      vec4 worldPlace = vec4(transformed, 1.0);
      #ifdef USE_BATCHING
        worldPlace = batchingMatrix * worldPlace;
      #endif
      #ifdef USE_INSTANCING
        worldPlace = instanceMatrix * worldPlace;
      #endif
      vWorldPlace = (modelMatrix * worldPlace).xyz;`,
    ),
    fragmentShader: `
      uniform float period;
      varying vec3 vWorldPlace;
      #include <clipping_planes_pars_fragment>
      void main() {
        #include <clipping_planes_fragment>
        gl_FragColor = vec4(fract(vWorldPlace / period), 1.0);
      }`,
  });
}
