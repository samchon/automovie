import type { IAutoMovieFilmShading } from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderFormationCycle } from "../../scene/formation/IAutoMovieRenderFormationCycle";
import type { IAutoMovieRenderFilmIndirectRenderer } from "../../scene/lighting/IAutoMovieRenderFilmIndirectRenderer";
import { readBoundFormationCycle } from "../formation-instancing/readBoundFormationCycle";
import type { ILeafFlutter } from "../leaf-flutter/ILeafFlutter";
import { readBoundLeafFlutter } from "../leaf-flutter/readBoundLeafFlutter";
import type { IMaterialSwap } from "../render-modes/IMaterialSwap";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import { collectSceneMeshes } from "../scene-assembly/collectSceneMeshes";
import { readDualQuaternionSkinning } from "../skeletal-pose/readDualQuaternionSkinning";
import { readEightSlotSkinning } from "../skeletal-pose/readEightSlotSkinning";
import { readSparseMorphMesh } from "../skeletal-pose/readSparseMorphMesh";
import type { FilmMaskSlots } from "./FilmMaskSlots";
import type { IFilmIndirectStage } from "./IFilmIndirectStage";
import type { IFilmIndirectTargets } from "./IFilmIndirectTargets";
import type { IFilmOcclusionRaster } from "./IFilmOcclusionRaster";
import { collectFilmOverlays } from "./collectFilmOverlays";
import { drawFilmIndirectPass } from "./drawFilmIndirectPass";
import { prepareFilmIndirectTargets } from "./prepareFilmIndirectTargets";
import { resolveFilmOcclusionMaterial } from "./resolveFilmOcclusionMaterial";
import { restoreFilmDestination } from "./restoreFilmDestination";

/**
 * Measure the occlusion visibility of this draw into the visibility target:
 * a depth and view-space normal prepass at the beauty raster with the
 * background and display overlays off, the horizon search, then its blur.
 *
 * When any mesh in the scene carries a formation cycle, dual-quaternion or
 * eight-slot skin, CSR sparse GPU morph layout or leaves turning in the wind,
 * the prepass swaps each mesh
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
  let prepared: boolean = false;
  try {
    // 4. Depth and view-space normals at the beauty raster.
    for (const object of overlays.keys()) object.layers.mask = 0;
    scene.background = null;
    const meshes: THREE.Mesh[] = collectSceneMeshes(scene);
    const patched: (THREE.Material | THREE.Material[])[] = [];
    const live: Set<THREE.MeshNormalMaterial> = new Set();
    const masks: FilmMaskSlots = new Map();
    let repeatedSample: boolean = props.sample > 0;
    for (let i: number = 0; i < meshes.length; ++i) {
      const mesh: THREE.Mesh = meshes[i]!;
      const cycle: IAutoMovieRenderFormationCycle | null =
        readBoundFormationCycle(mesh);
      const dual: boolean = readDualQuaternionSkinning(mesh);
      const eight: boolean = readEightSlotSkinning(mesh);
      const sparse: boolean = readSparseMorphMesh(mesh);
      const leaves: ILeafFlutter | null = readBoundLeafFlutter(mesh);
      function project(source: THREE.Material): THREE.Material {
        if (!source.visible) return source;
        const normal: THREE.MeshNormalMaterial = resolveFilmOcclusionMaterial(
          stage,
          cycle,
          dual,
          eight,
          sparse,
          source,
          masks,
          leaves,
        );
        if (normal !== stage.normal) {
          if (repeatedSample && !stage.lastNormalVariants.has(normal))
            repeatedSample = false;
          live.add(normal);
        }
        return normal;
      }
      const source: THREE.Material | THREE.Material[] = mesh.material;
      if (Array.isArray(source)) {
        patched.push(source.map(project));
      } else patched.push(project(source));
    }
    // Accumulation starts each layer at sample zero. Equal sets on later
    // samples reuse that layer without aging the other side of the transition.
    // A changed set always advances retirement, even within the shutter.
    if (!repeatedSample || live.size !== stage.lastNormalVariants.size) {
      for (const [cycle, modes] of stage.normalVariants) {
        for (const [key, variant] of modes)
          if (!live.has(variant) && !stage.lastNormalVariants.has(variant)) {
            modes.delete(key);
            variant.dispose();
          }
        if (modes.size === 0) stage.normalVariants.delete(cycle);
      }
      stage.lastNormalVariants = live;
    }
    prepared = true;
    if (live.size !== 0) {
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
  } catch (error) {
    const cleanup: Array<() => void> = [];
    if (!prepared) {
      // Earlier meshes can have rebound slots or admitted fresh cycles.
      // Do not keep partial bindings across retries.
      for (const modes of stage.normalVariants.values())
        for (const variant of modes.values())
          cleanup.push((): void => variant.dispose());
      stage.normalVariants.clear();
      stage.lastNormalVariants.clear();
    }
    for (const swap of swaps)
      cleanup.push((): void => { swap.mesh.material = swap.material; });
    for (const [object, mask] of overlays)
      cleanup.push((): void => { object.layers.mask = mask; });
    cleanup.push(
      (): void => {
        scene.overrideMaterial = override;
      },
      (): void => {
        scene.background = background;
      },
      (): void => renderer.setRenderTarget(priorTarget),
      (): void => {
        renderer.autoClear = priorClear;
      },
    );
    restoreRenderModeState(cleanup, { error });
  }
  restoreFilmDestination(renderer, priorTarget, priorClear);
}
