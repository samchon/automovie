import type { IAutoMovieFilmShading } from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderFilmIndirectRenderer } from "../../scene/lighting/IAutoMovieRenderFilmIndirectRenderer";
import type { IAutoMovieRenderFormationCycle } from "../../scene/formation/IAutoMovieRenderFormationCycle";
import { readBoundFormationCycle } from "../formation-instancing/readBoundFormationCycle";
import type { IMaterialSwap } from "../render-modes/IMaterialSwap";
import { collectSceneMeshes } from "../scene-assembly/collectSceneMeshes";
import { readDualQuaternionSkinning } from "../skeletal-pose/readDualQuaternionSkinning";
import { readEightSlotSkinning } from "../skeletal-pose/readEightSlotSkinning";
import { readSparseMorphMesh } from "../skeletal-pose/readSparseMorphMesh";
import type { IFilmIndirectStage } from "./IFilmIndirectStage";
import type { IFilmIndirectTargets } from "./IFilmIndirectTargets";
import type { IFilmOcclusionRaster } from "./IFilmOcclusionRaster";
import { collectFilmOverlays } from "./collectFilmOverlays";
import { drawFilmIndirectPass } from "./drawFilmIndirectPass";
import { prepareFilmIndirectTargets } from "./prepareFilmIndirectTargets";
import { resolveFilmOcclusionMaterial } from "./resolveFilmOcclusionMaterial";

/**
 * Measure the occlusion visibility of this draw into the visibility target:
 * a depth and view-space normal prepass at the beauty raster with the
 * background and display overlays off, the horizon search, then its blur.
 *
 * When any mesh in the scene carries a formation cycle, dual-quaternion or
 * eight-slot skin, or CSR sparse GPU morph layout, the prepass swaps each mesh
 * onto a cached vertex-matched `MeshNormalMaterial` instead of binding the
 * unpatched `scene.overrideMaterial`, keeping depth and view-space normals
 * aligned with the beauty pass (#5149).
 */
export function occludeFilmIndirectStage(
  stage: IFilmIndirectStage,
  renderer: IAutoMovieRenderFilmIndirectRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  occlusion: IAutoMovieFilmShading.IOcclusion,
  props: IFilmOcclusionRaster,
): void {
  const targets: IFilmIndirectTargets = prepareFilmIndirectTargets(
    stage,
    props.width,
    props.height,
  );
  const background: THREE.Scene["background"] = scene.background;
  const override: THREE.Material | null = scene.overrideMaterial;
  const priorTarget: THREE.WebGLRenderTarget | null = renderer.getRenderTarget();
  const priorClear: boolean = renderer.autoClear;

  // Display overlays state no scene light and are drawn after the response,
  // so they occlude nothing.
  const overlays: Map<THREE.Object3D, number> = collectFilmOverlays(scene);
  const swaps: IMaterialSwap[] = [];
  try {
    // 4. Depth and view-space normals at the beauty raster.
    for (const object of overlays.keys()) object.layers.mask = 0;
    scene.background = null;
    const meshes: THREE.Mesh[] = collectSceneMeshes(scene);
    const patched: (THREE.Material | THREE.Material[])[] = [];
    const live: Set<THREE.MeshNormalMaterial> = new Set();
    let needsPerMeshOverride: boolean = false;
    for (let i: number = 0; i < meshes.length; ++i) {
      const mesh: THREE.Mesh = meshes[i]!;
      const cycle: IAutoMovieRenderFormationCycle | null =
        readBoundFormationCycle(mesh);
      const dual: boolean = readDualQuaternionSkinning(mesh);
      const eight: boolean = readEightSlotSkinning(mesh);
      const sparse: boolean = readSparseMorphMesh(mesh);
      function project(source: THREE.Material): THREE.Material {
        if (!source.visible) return source;
        const normal: THREE.MeshNormalMaterial = resolveFilmOcclusionMaterial(
          stage, cycle, dual, eight, sparse, source,
        );
        if (normal !== stage.normal) {
          live.add(normal);
          needsPerMeshOverride = true;
        }
        return normal;
      }
      const source: THREE.Material | THREE.Material[] = mesh.material;
      if (Array.isArray(source)) {
        patched.push(source.map(project));
      } else patched.push(project(source));
    }
    // A stage can outlive its scenes. Drop the maps and cycle references of
    // retired variants without disposing borrowed source textures.
    for (const [cycle, modes] of stage.normalVariants) {
      for (const [key, variant] of modes)
        if (!live.has(variant)) {
          modes.delete(key);
          variant.dispose();
        }
      if (modes.size === 0) stage.normalVariants.delete(cycle);
    }
    if (needsPerMeshOverride) {
      scene.overrideMaterial = null;
      for (let i: number = 0; i < meshes.length; ++i) {
        const mesh: THREE.Mesh = meshes[i]!;
        swaps.push({ mesh, material: mesh.material });
        mesh.material = patched[i]!;
      }
    } else {
      scene.overrideMaterial = stage.normal;
    }
    renderer.autoClear = true;
    renderer.setRenderTarget(targets.normal);
    renderer.render(scene, camera);
    for (const swap of swaps) swap.mesh.material = swap.material;
    swaps.length = 0;
    scene.overrideMaterial = override;
    scene.background = background;
    for (const [object, mask] of overlays) object.layers.mask = mask;

    // 5. Horizon search, then the blur over the pattern's period.
    const projection: THREE.Matrix4 = camera.projectionMatrix;
    const inverse: THREE.Matrix4 = camera.projectionMatrixInverse;
    const o: Record<string, THREE.IUniform> = stage.occlusion.uniforms;
    o.tDepth!.value = targets.normal.depthTexture;
    o.tNormal!.value = targets.normal.texture;
    stage.projection.copy(projection);
    stage.inverseProjection.copy(inverse);
    stage.resolution.set(props.width, props.height);
    o.uRadius!.value = occlusion.radius;
    o.uSample!.value = props.sample;
    drawFilmIndirectPass(stage, renderer, stage.occlusion, targets.raw);
    const b: Record<string, THREE.IUniform> = stage.blur.uniforms;
    b.tVisibility!.value = targets.raw.texture;
    b.tDepth!.value = targets.normal.depthTexture;
    stage.blurInverseProjection.copy(inverse);
    stage.blurResolution.set(props.width, props.height);
    drawFilmIndirectPass(stage, renderer, stage.blur, targets.visibility);
    stage.uniforms.uFilmOcclusion!.value = targets.visibility.texture;
    stage.filmResolution.set(props.width, props.height);
  } finally {
    for (const swap of swaps) swap.mesh.material = swap.material;
    for (const [object, mask] of overlays) object.layers.mask = mask;
    scene.overrideMaterial = override;
    scene.background = background;
    renderer.setRenderTarget(priorTarget);
    renderer.autoClear = priorClear;
  }
}
