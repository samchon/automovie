/**
 * The vertex program of a control picture's own material.
 *
 * It holds every vertex stage of three.js in the order of its built-in
 * materials, so batches, instances, morph targets, skins, cutout maps, clipping
 * planes and any bound deformation place the surface where beauty places it.
 *
 * @param declarations Uniforms and varyings of the picture.
 * @param offset Statements on `transformed` in model space, before projection.
 * @param result Statements that may read `mvPosition`.
 * @reference three.js r187, src/renderers/shaders/ShaderLib/meshnormal.glsl.js; https://github.com/mrdoob/three.js
 */
export function createSurfaceVertexShader(
  declarations: string,
  offset: string,
  result: string,
): string {
  return `
    #include <common>
    #include <batching_pars_vertex>
    #include <uv_pars_vertex>
    #include <morphtarget_pars_vertex>
    #include <skinning_pars_vertex>
    #include <clipping_planes_pars_vertex>
    ${declarations}
    void main() {
      #include <uv_vertex>
      #include <batching_vertex>
      #include <beginnormal_vertex>
      #include <morphinstance_vertex>
      #include <morphnormal_vertex>
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      #include <begin_vertex>
      #include <morphtarget_vertex>
      #include <skinning_vertex>
      ${offset}
      #include <project_vertex>
      #include <clipping_planes_vertex>
      ${result}
    }`;
}
