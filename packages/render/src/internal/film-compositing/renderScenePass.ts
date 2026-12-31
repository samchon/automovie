import type { IAutoMovieSceneEnvironment } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import type { IAutoMovieRenderScenePassRenderer } from "../../scene/viewer/IAutoMovieRenderScenePassRenderer";
import { applyRendererEnvironment } from "../environment-lighting/applyRendererEnvironment";
import { hasMaterialDisplacement } from "../displayed-geometry/hasMaterialDisplacement";
import { matchesStockDisplayShader } from "../displayed-geometry/matchesStockDisplayShader";
import { invalidateShadowPrograms } from "../environment-lighting/invalidateShadowPrograms";
import { nameUndrawnShadows } from "../environment-lighting/nameUndrawnShadows";
import { resetSceneShadowTargets } from "../environment-lighting/resetSceneShadowTargets";
import { applyRenderMode } from "../render-modes/applyRenderMode";
import { guardRenderModeRetirement } from "../render-modes/guardRenderModeRetirement";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import { findRenderPass } from "../render-passes/findRenderPass";
import { readPassTraits } from "../render-passes/readPassTraits";
import { PanoramaCamera } from "../scene-assembly/PanoramaCamera";
import { collectImageProxyOverrides } from "../image-proxy/collectImageProxyOverrides";
import { withDetailTiers } from "../model-lod/withDetailTiers";
import { collectSceneVisibilityOverrides } from "../visibility/collectSceneVisibilityOverrides";
import { withScopedVisibility } from "../visibility/withScopedVisibility";
import { readSceneMedia } from "../volumetric-lighting/readSceneMedia";
import type { IRenderScenePassImplementationPriorShadows } from "./IRenderScenePassImplementationPriorShadows";
import { drawBeautyScene } from "./drawBeautyScene";
import { drawPanorama } from "./drawPanorama";
import { drawSceneMedium } from "./drawSceneMedium";
import { drawStructuralScene } from "./drawStructuralScene";

/**
 * Draw a scene sample under reversible environment and material-pass owners. A
 * beauty pass of a scene carrying a medium draws it through a film's response
 * stage, kept for the renderer, with this pass's own curve. Both owners are
 * restored independently, even after drawing or one restore fails. The primary
 * failure remains first rather than being replaced by a secondary restoration
 * error. Caller-owned scene and renderer are retained.
 *
 * The scene supplies the pass and camera. Setup and restoration visit the
 * affected objects and material slots. An ordinary camera requests one view.
 * A panorama requests the six faces of a cube and a raster copy per face,
 * with each face sized by drawPanorama to match the central angular density.
 * Geometry, shadow and medium costs remain those of the selected drawer.
 * No view is skipped for cost. A failed view ends the draw and the caller
 * receives the failure together with any cleanup errors.
 */
export function renderScenePass(
  renderer: IAutoMovieRenderScenePassRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  environment: IAutoMovieSceneEnvironment | null | undefined,
  pass: string,
  delivery?: IAutoMovieSceneEnvironment["toneMapping"],
  passes?: readonly IAutoMovieRenderPass[],
): void {
  guardRenderModeRetirement(scene);
  const priorShadows: IRenderScenePassImplementationPriorShadows = {
    enabled: renderer.shadowMap.enabled,
    type: renderer.shadowMap.type,
  };
  // The film's own picture alone has the scene's light: its environment, its
  // shadow maps and its medium.
  const lit: boolean = readPassTraits(findRenderPass(pass, passes)).samples;
  if (lit) nameUndrawnShadows(scene, environment?.shadows ?? null);
  const handle: ReturnType<typeof applyRendererEnvironment> =
    applyRendererEnvironment(renderer, environment, lit, delivery);
  const shadowProgramsChanged: boolean =
    priorShadows.enabled !== renderer.shadowMap.enabled ||
    priorShadows.type !== renderer.shadowMap.type;
  const shadowTargetsChanged: boolean =
    priorShadows.type !== renderer.shadowMap.type;
  let targetRetirementFailed: boolean = false;
  function retireShadowTargets(): void {
    try {
      restoreRenderModeState([
        (): void => {
          renderer.shadowMap.needsUpdate = true;
        },
        (): void => {
          resetSceneShadowTargets(scene, renderer);
        },
      ]);
    } catch (error) {
      targetRetirementFailed = true;
      throw error;
    }
  }
  let mode: ReturnType<typeof applyRenderMode> | undefined;
  const failures: unknown[] = [];
  try {
    if (shadowProgramsChanged) invalidateShadowPrograms(scene);
    if (shadowTargetsChanged) retireShadowTargets();
    // Snapshot meshes whose original material has GPU displacement or a custom
    // vertex shader BEFORE applyRenderMode swaps materials for structural passes.
    const unboundedByMaterial: Set<THREE.Object3D> = new Set();
    scene.traverseVisible((object: THREE.Object3D): void => {
      if (!(object instanceof THREE.Mesh)) return;
      const materials: readonly THREE.Material[] = Array.isArray(object.material)
        ? object.material
        : [object.material];
      if (
        materials.some(
          (material: THREE.Material): boolean =>
            hasMaterialDisplacement(material) ||
            !matchesStockDisplayShader(object, material, "ray"),
        )
      ) {
        unboundedByMaterial.add(object);
      }
    });
    mode = applyRenderMode(
      scene,
      pass,
      passes === undefined ? {} : { passes },
    );
    // Structural passes ignore a medium, as they ignore fog. Plan conservative
    // visibility (#8762), certified model LOD (#8763) and cost-bounded image
    // proxies (#8764) for this view and pass, restoring all original visibility
    // and full-resolution geometry unconditionally on return or throw.
    const passKind: "beauty" | "structural" | "reflection" =
      pass === "reflection" ? "reflection" : lit ? "beauty" : "structural";
    const isPanorama: boolean = camera instanceof PanoramaCamera;
    const shadowsActive: boolean = renderer.shadowMap.enabled === true;
    // Read viewport lazily and safely ONLY when at least one visible object in
    // the scene carries certified LOD metadata or an image proxy, so context-free
    // renderers never receive unnecessary viewport calls or mask draw errors.
    let hasCertifiedLod: boolean = false;
    let hasImageProxy: boolean = false;
    if (passKind === "beauty" && !isPanorama) {
      scene.traverseVisible((object: THREE.Object3D): void => {
        if (object.userData.automovieImageProxy !== undefined) hasImageProxy = true;
        if (
          !hasCertifiedLod &&
          object instanceof THREE.Mesh &&
          object.userData.automovieCertifiedLod !== undefined
        ) {
          hasCertifiedLod = true;
        }
      });
    }
    const viewport: { readonly width: number; readonly height: number } | null =
      hasCertifiedLod || hasImageProxy ? readPassViewport(renderer) : null;
    function draw(view: THREE.Camera): void {
      const visibilityOverrides = collectSceneVisibilityOverrides(
        scene,
        isPanorama ? camera : view,
        passKind,
        unboundedByMaterial,
        // A renderer's own clip planes can cut the wall but not what it hides.
        (renderer.clippingPlanes?.length ?? 0) === 0,
      );
      const passFlags = { shadowsActive, panorama: isPanorama };
      const proxyOverrides = collectImageProxyOverrides(
        scene,
        view,
        passKind,
        {
          ...passFlags,
          viewport,
          ...(environment === undefined ? {} : { environment }),
        },
      );
      function paint(): void {
        if (!lit) drawStructuralScene(renderer, scene, view, pass, passes);
        else if (readSceneMedia(scene).length !== 0)
          drawSceneMedium(renderer, scene, view);
        else drawBeautyScene(renderer, scene, view);
      }
      withScopedVisibility([...visibilityOverrides, ...proxyOverrides], (): void => {
        if (hasCertifiedLod)
          withDetailTiers(
            { scene, camera: view, viewport, pass: passKind, ...passFlags },
            paint,
          );
        else paint();
      });
    }
    if (camera instanceof PanoramaCamera)
      drawPanorama(
        renderer as IAutoMovieRenderScenePassRenderer & Pick<THREE.WebGLRenderer, "autoClear">,
        scene,
        camera,
        lit,
        draw,
      );
    else draw(camera);
  } catch (error) {
    failures.push(error);
  }
  if (mode !== undefined)
    try {
      mode.restore();
    } catch (error) {
      failures.push(error);
    }
  try {
    handle.restore();
  } catch (error) {
    failures.push(error);
  }
  if (shadowProgramsChanged)
    try {
      invalidateShadowPrograms(scene);
    } catch (error) {
      failures.push(error);
    }
  if (shadowTargetsChanged && !targetRetirementFailed)
    try {
      retireShadowTargets();
    } catch (error) {
      failures.push(error);
    }
  if (failures.length === 1) throw failures[0];
  if (failures.length > 1)
    throw new AggregateError(
      failures,
      "Scene rendering or pass restoration failed.",
    );
}

function readPassViewport(
  renderer: IAutoMovieRenderScenePassRenderer,
): { readonly width: number; readonly height: number } | null {
  const scratch: THREE.Vector4 = new THREE.Vector4();
  if (typeof renderer.getCurrentViewport === "function") {
    try {
      renderer.getCurrentViewport(scratch);
      if (scratch.z > 0 && scratch.w > 0)
        return { width: scratch.z, height: scratch.w };
    } catch {
      // Context-free or mock renderer without a live WebGL viewport: fall back to full geometry.
    }
  }
  if (typeof renderer.getViewport === "function") {
    try {
      renderer.getViewport(scratch);
      if (scratch.z > 0 && scratch.w > 0)
        return { width: scratch.z, height: scratch.w };
    } catch {
      // Context-free or mock renderer without a live WebGL viewport: fall back to full geometry.
    }
  }
  return null;
}
