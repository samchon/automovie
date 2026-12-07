import * as THREE from "three";

/**
 * A depth material normalized on a scene-stable metric range instead of the
 * camera's clip planes. The vertex stage includes three's morph and skinning
 * chunks in the order of its own depth shader (a plain rigid mesh compiles them
 * out), so the depth of a posed skinned character with correctives is the
 * deformed surface's, morph before skin, not the bind pose's. Both stages
 * include three's clipping chunks, so a clipping plane given to the material
 * cuts the pass as it cuts a built-in material.
 */
export function makeNormalizedDepthMaterial(
  range: number,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    clipping: true,
    uniforms: { depthRange: { value: range } },
    vertexShader: `
      #include <common>
      #include <morphtarget_pars_vertex>
      #include <skinning_pars_vertex>
      #include <clipping_planes_pars_vertex>
      varying float vViewZ;
      void main() {
        #include <skinbase_vertex>
        #include <morphinstance_vertex>
        #include <begin_vertex>
        #include <morphtarget_vertex>
        #include <skinning_vertex>
        vec4 worldPosition = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          worldPosition = instanceMatrix * worldPosition;
        #endif
        vec4 mvPosition = modelViewMatrix * worldPosition;
        vViewZ = -mvPosition.z;
        gl_Position = projectionMatrix * mvPosition;
        #include <clipping_planes_vertex>
      }`,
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
