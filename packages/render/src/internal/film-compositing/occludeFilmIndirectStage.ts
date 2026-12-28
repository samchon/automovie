import type { IAutoMovieFilmShading } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderFilmIndirectRenderer } from "../../scene/lighting/IAutoMovieRenderFilmIndirectRenderer";
import { withoutShadowMaps } from "../environment-lighting/withoutShadowMaps";
import type { IMaterialSwap } from "../render-modes/IMaterialSwap";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import { collectSceneMeshes } from "../scene-assembly/collectSceneMeshes";
import { isMesh } from "../three-kinds/isMesh";
import type { IVertexDeformation } from "../vertex-deformation/IVertexDeformation";
import { readVertexDeformations } from "../vertex-deformation/readVertexDeformations";
import { FILM_OCCLUSION_DEFAULTS } from "./FILM_OCCLUSION_DEFAULTS";
import type { FilmMaskSlots } from "./FilmMaskSlots";
import type { IFilmIndirectStage } from "./IFilmIndirectStage";
import type { IFilmIndirectTargets } from "./IFilmIndirectTargets";
import type { IFilmOcclusionRaster } from "./IFilmOcclusionRaster";
import type { IFilmOverlays } from "./IFilmOverlays";
import { collectFilmOverlays } from "./collectFilmOverlays";
import { drawFilmIndirectPass } from "./drawFilmIndirectPass";
import { prepareFilmIndirectTargets } from "./prepareFilmIndirectTargets";
import { resolveFilmOcclusionMaterial } from "./resolveFilmOcclusionMaterial";
import { restoreFilmDestination } from "./restoreFilmDestination";

/**
 * Measure the occlusion visibility of this draw into the visibility target:
 * a depth and view-space normal prepass at the beauty raster with the
 * background, the display overlays and the shadow maps off, the horizon search, then its blur. The
 * search runs once for each output pixel, and the blur carries it to every
 * pixel of the raster.
 *
 * When any mesh in the scene has a bound vertex deformation or a cutout, the
 * prepass swaps each mesh onto a cached vertex-matched `MeshNormalMaterial` instead of binding the
 * unpatched `scene.overrideMaterial`, keeping depth and view-space normals
 * aligned with the beauty pass (#5149).
 *
 * A blended surface that writes no depth covers only a share of what lies behind it. Its
 * whole sheet would stand in the prepass as an opaque wall, so it is left out and hides nothing.
 *
 * @param shown The visible objects of the scene, where the caller lists them.
 */
export function occludeFilmIndirectStage(
  stage: IFilmIndirectStage,
  renderer: IAutoMovieRenderFilmIndirectRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  occlusion: IAutoMovieFilmShading.IOcclusion,
  props: IFilmOcclusionRaster,
  shown?: readonly THREE.Object3D[],
): void {
  // Keep every texel in the search when the picture has too few samples
  // to visit all the cells of an output pixel.
  const side: number = props.supersample ?? 1;
  const block: number = (props.samples ?? 1) >= side * side ? side : 1;
  const targets: IFilmIndirectTargets = prepareFilmIndirectTargets(
    stage,
    props.width,
    props.height,
    block,
  );
  const background: THREE.Scene["background"] = scene.background;
  const override: THREE.Material | null = scene.overrideMaterial;
  const priorTarget: THREE.WebGLRenderTarget | null = renderer.getRenderTarget();
  const priorClear: boolean = renderer.autoClear;

  // Display overlays state no scene light and are drawn after the response,
  // so they occlude nothing.
  const { masks: overlays }: IFilmOverlays = collectFilmOverlays(scene, shown);
  const swaps: IMaterialSwap[] = [];
  let prepared: boolean = false;
  try {
    // 4. Depth and view-space normals at the beauty raster.
    for (const object of overlays.keys()) object.layers.mask = 0;
    scene.background = null;
    const meshes: THREE.Mesh[] =
      shown === undefined
        ? collectSceneMeshes(scene)
        : collectShownMeshes(shown);
    const patched: (THREE.Material | THREE.Material[])[] = [];
    const live: Set<THREE.MeshNormalMaterial> = new Set();
    const masks: FilmMaskSlots = new Map();
    let repeatedSample: boolean = props.sample > 0;
    let hasOmitted: boolean = false;
    for (let i: number = 0; i < meshes.length; ++i) {
      const mesh: THREE.Mesh = meshes[i]!;
      const deformations: readonly IVertexDeformation[] =
        readVertexDeformations(mesh);
      function project(source: THREE.Material): THREE.Material {
        if (!source.visible) return source;
        if (source.transparent && !source.depthWrite) {
          hasOmitted = true;
          return (stage.omitted ??= new THREE.MeshNormalMaterial({
            visible: false,
          }));
        }
        const normal: THREE.MeshNormalMaterial = resolveFilmOcclusionMaterial(
          stage,
          deformations,
          source,
          masks,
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
      for (const [key, variant] of stage.normalVariants)
        if (!live.has(variant) && !stage.lastNormalVariants.has(variant)) {
          stage.normalVariants.delete(key);
          variant.dispose();
        }
      stage.lastNormalVariants = live;
    }
    prepared = true;
    if (live.size !== 0 || hasOmitted) {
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
    withoutShadowMaps(renderer, (): void => renderer.render(scene, camera));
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
    o.uFalloff!.value = occlusion.falloff ?? FILM_OCCLUSION_DEFAULTS.falloff;
    o.uThin!.value = occlusion.thin ?? FILM_OCCLUSION_DEFAULTS.thin;
    // Visibility is a mean over the slices, and each sample turns them on, so the
    // samples of a picture share its slices.
    o.uDirections!.value = Math.ceil(
      (occlusion.directions ?? FILM_OCCLUSION_DEFAULTS.directions) /
        (props.samples ?? 1),
    );
    o.uSteps!.value = occlusion.steps ?? FILM_OCCLUSION_DEFAULTS.steps;
    o.uSample!.value = props.sample;
    // Each sample of a picture searches another texel of the blocks.
    stage.block.value = block;
    stage.cell.set(
      props.sample % block,
      Math.floor(props.sample / block) % block,
    );
    drawFilmIndirectPass(stage, renderer, stage.occlusion, targets.raw);
    const b: Record<string, THREE.IUniform> = stage.blur.uniforms;
    b.tVisibility!.value = targets.raw.texture;
    b.tDepth!.value = targets.normal.depthTexture;
    b.tNormal!.value = targets.normal.texture;
    stage.blurInverseProjection.copy(inverse);
    stage.blurResolution.set(props.width, props.height);
    drawFilmIndirectPass(stage, renderer, stage.blur, targets.visibility);
    stage.uniforms.uFilmOcclusion!.value = targets.visibility.texture;
    stage.filmResolution.set(props.width, props.height);
  } catch (error) {
    const cleanup: Array<() => void> = [];
    if (!prepared) {
      // Earlier meshes can have rebound slots or admitted fresh deformations.
      // Do not keep partial bindings across retries.
      for (const variant of stage.normalVariants.values())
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

/** Collect visible meshes from an already-traversed visible object list. */
function collectShownMeshes(shown: readonly THREE.Object3D[]): THREE.Mesh[] {
  const meshes: THREE.Mesh[] = [];
  for (let i: number = 0; i < shown.length; ++i) {
    const object: THREE.Object3D = shown[i]!;
    if (isMesh(object)) meshes.push(object);
  }
  return meshes;
}
