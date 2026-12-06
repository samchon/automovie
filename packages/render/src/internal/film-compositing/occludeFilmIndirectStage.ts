import type { IAutoMovieFilmShading } from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderFilmIndirectRenderer } from "../../scene/IAutoMovieRenderFilmIndirectRenderer";
import { collectFilmOverlays } from "./collectFilmOverlays";
import { drawFilmIndirectPass } from "./drawFilmIndirectPass";
import type { IFilmIndirectStage } from "./IFilmIndirectStage";
import type { IFilmIndirectTargets } from "./IFilmIndirectTargets";
import type { IFilmOcclusionRaster } from "./IFilmOcclusionRaster";
import { prepareFilmIndirectTargets } from "./prepareFilmIndirectTargets";

/**
 * Measure the occlusion visibility of this draw into the visibility target:
 * a depth and view-space normal prepass at the beauty raster with the
 * background and display overlays off, the horizon search, then its blur.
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

  // Display overlays state no scene light and are drawn after the response,
  // so they occlude nothing.
  const overlays: Map<THREE.Object3D, number> = collectFilmOverlays(scene);
  try {
    // 4. Depth and view-space normals at the beauty raster.
    for (const object of overlays.keys()) object.layers.mask = 0;
    scene.background = null;
    scene.overrideMaterial = stage.normal;
    renderer.autoClear = true;
    renderer.setRenderTarget(targets.normal);
    renderer.render(scene, camera);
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
    for (const [object, mask] of overlays) object.layers.mask = mask;
    scene.overrideMaterial = override;
    scene.background = background;
  }
}
