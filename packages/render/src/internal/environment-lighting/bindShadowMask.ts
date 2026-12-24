import * as THREE from "three";

import { selectFormationShadowPalette } from "../formation-instancing/selectFormationShadowPalette";
import { applyMaskCoverage } from "../material-textures/applyMaskCoverage";
import { BLENDED_PROJECTIONS } from "./BLENDED_PROJECTIONS";
import type { IShadowMask } from "./IShadowMask";
import { SHADOW_MASKS } from "./SHADOW_MASKS";
import { SHADOW_MASK_BINDINGS } from "./SHADOW_MASK_BINDINGS";
import { ditherShadowCoverage } from "./ditherShadowCoverage";
import { shadowPassing } from "./shadowPassing";

/**
 * Let a mesh cast the shadow of each of its materials: whole for a solid, cut
 * where a mask cuts it, and lighter by the light a blend or a glass lets by.
 *
 * WebGLShadowMap selects the group's own depth or distance projection before
 * this callback. Keep its side, maps, clipping, displacement and vertex hooks.
 * Consecutive groups can reuse a projection with different uniform values.
 * Call it again when the mesh takes another material.
 */
export function bindShadowMask(mesh: THREE.Mesh): void {
  const materials: THREE.Material[] = [mesh.material].flat();
  const blended: boolean = materials.some(
    (material: THREE.Material): boolean => shadowPassing(material) >= 0,
  );
  if (
    !blended &&
    !materials.some(
      (material: THREE.Material): boolean => material.alphaTest > 0,
    )
  )
    return;
  if (blended) {
    mesh.customDepthMaterial ??= BLENDED_PROJECTIONS.depth;
    mesh.customDistanceMaterial ??= BLENDED_PROJECTIONS.distance;
  }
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
    const passing: number = shadowPassing(source);
    const known: IShadowMask | undefined = SHADOW_MASKS.get(depth);
    if (known === undefined && source.alphaTest <= 0 && passing < 0) return;
    const vertex: boolean = source.vertexColors &&
      geometry.getAttribute("color")?.itemSize === 4;
    // Three shares an untextured projection among unrelated meshes. Resolve
    // a constant predicate directly, leaving that shared program untouched.
    if (
      known === undefined &&
      !vertex &&
      !depth.map &&
      !depth.alphaMap &&
      depth !== mesh.customDepthMaterial &&
      depth !== mesh.customDistanceMaterial
    ) {
      depth.alphaTest =
        Math.fround(source.opacity) < Math.fround(source.alphaTest) ? 2 : 0;
      renderer.state.useProgram(null as unknown as WebGLProgram);
      return;
    }
    // Three casts a material that covers samples at one half, not at its cutoff.
    if (source.alphaTest > 0) depth.alphaTest = source.alphaTest;
    const mask: IShadowMask = known ?? learn(depth);
    const layout: string = `${depth.map?.channel}:${depth.alphaMap?.channel}:${vertex}:${depth.alphaTest > 0}`;
    depth.opacity = source.opacity;
    depth.vertexColors = vertex;
    mask.passing.value = passing;
    if (layout !== mask.layout) {
      depth.needsUpdate = true;
      mask.layout = layout;
    }
    // WebGLRenderer otherwise skips the uniform upload for adjacent groups
    // with the same material and program, including different map transforms.
    renderer.state.useProgram(null as unknown as WebGLProgram);
  };
}

/** Teach a projection the coverage of what it draws. */
function learn(depth: THREE.Material): IShadowMask {
  const mask: IShadowMask = { layout: "", passing: { value: -1 } };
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
    ditherShadowCoverage(shader, mask);
  };
  depth.customProgramCacheKey = (): string => key() + "::shadow-mask";
  SHADOW_MASKS.set(depth, mask);
  return mask;
}
