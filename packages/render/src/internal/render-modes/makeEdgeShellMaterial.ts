import * as THREE from "three";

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
    vertexShader: `
      #include <common>
      #include <morphtarget_pars_vertex>
      #include <skinning_pars_vertex>
      #include <clipping_planes_pars_vertex>
      uniform float edgeWidth;
      void main() {
        #include <morphinstance_vertex>
        #include <beginnormal_vertex>
        #include <morphnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        #include <morphtarget_vertex>
        #include <skinning_vertex>
        transformed += normalize(objectNormal) * edgeWidth;
        vec4 worldPosition = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          worldPosition = instanceMatrix * worldPosition;
        #endif
        vec4 mvPosition = modelViewMatrix * worldPosition;
        gl_Position = projectionMatrix * mvPosition;
        #include <clipping_planes_vertex>
      }`,
    fragmentShader: `
      #include <clipping_planes_pars_fragment>
      void main() {
        #include <clipping_planes_fragment>
        gl_FragColor = vec4(1.0, 1.0, 1.0, 1.0);
      }`,
  });
}
