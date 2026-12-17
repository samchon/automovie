import * as THREE from "three";

import { selectFormationShadowPalette } from "../formation-instancing/selectFormationShadowPalette";
import { applyMaskCoverage } from "../material-textures/applyMaskCoverage";
import { SHADOW_MASK_BINDINGS } from "./SHADOW_MASK_BINDINGS";
import { SHADOW_MASK_VARIANTS } from "./SHADOW_MASK_VARIANTS";

/**
 * WebGLShadowMap selects the group's own depth or distance projection before
 * this callback. Keep its side, maps, clipping, displacement and vertex hooks.
 * Consecutive groups can reuse a projection with different uniform values.
 */
export function bindShadowMask(mesh: THREE.Mesh): void {
  if (SHADOW_MASK_BINDINGS.has(mesh)) return;
  SHADOW_MASK_BINDINGS.add(mesh);
  const previous: THREE.Object3D["onBeforeShadow"] = mesh.onBeforeShadow;
  mesh.onBeforeShadow = function (
    ...args: Parameters<THREE.Object3D["onBeforeShadow"]>
  ): void {
    previous.apply(mesh, args);
    const [renderer, , , , geometry, material, group] = args;
    const source: THREE.Material = Array.isArray(mesh.material)
      ? selectFormationShadowPalette(geometry, mesh.material, group)
      : mesh.material;
    const depth: THREE.MeshDepthMaterial | THREE.MeshDistanceMaterial = material as THREE.MeshDepthMaterial | THREE.MeshDistanceMaterial;
    const last: string | undefined = SHADOW_MASK_VARIANTS.get(depth);
    if (last === undefined && source.alphaTest <= 0) return;
    const vertex: boolean = source.vertexColors &&
      geometry.getAttribute("color")?.itemSize === 4;
    // Three shares an untextured projection among unrelated meshes. Resolve
    // a constant predicate directly, leaving that shared program untouched.
    if (last === undefined && !vertex && !depth.map && !depth.alphaMap) {
      depth.alphaTest =
        Math.fround(source.opacity) < Math.fround(source.alphaTest) ? 2 : 0;
      renderer.state.useProgram(null as unknown as WebGLProgram);
      return;
    }
    if (last === undefined) {
      const compile: THREE.Material["onBeforeCompile"] = depth.onBeforeCompile;
      const key: () => string = depth.customProgramCacheKey === THREE.Material.prototype.customProgramCacheKey &&
        compile === THREE.Material.prototype.onBeforeCompile
        ? (): string => "automovie"
        : depth.customProgramCacheKey.bind(depth);
      depth.onBeforeCompile = function (
        shader: THREE.WebGLProgramParametersWithUniforms,
        context: THREE.WebGLRenderer,
      ): void {
        compile.call(this, shader, context);
        applyMaskCoverage(shader, "shadow");
      };
      depth.customProgramCacheKey = (): string => key() + "::shadow-mask";
    }
    const layout: string = `${depth.map?.channel}:${depth.alphaMap?.channel}:${vertex}:${depth.alphaTest > 0}`;
    depth.opacity = source.opacity;
    depth.vertexColors = vertex;
    if (layout !== last) {
      depth.needsUpdate = true;
      SHADOW_MASK_VARIANTS.set(depth, layout);
    }
    // WebGLRenderer otherwise skips the uniform upload for adjacent groups
    // with the same material and program, including different map transforms.
    renderer.state.useProgram(null as unknown as WebGLProgram);
  };
}
