import * as THREE from "three";

import { drawChosenMaterials } from "../raster-processing/drawChosenMaterials";
import { listShownObjects } from "../scene-assembly/listShownObjects";
import { isMesh } from "../three-kinds/isMesh";
import type { ISubsurfaceStage } from "./ISubsurfaceStage";
import { SUBSURFACE_UNIFORMS } from "./SUBSURFACE_UNIFORMS";
import { measureSubsurfacePixels } from "./measureSubsurfacePixels";
import { prepareSubsurfaceStage } from "./prepareSubsurfaceStage";
import { readSubsurfaceRadius } from "./readSubsurfaceRadius";

/**
 * Draw a beauty picture with the light of its scattering surfaces spread.
 *
 * The scattering surfaces are drawn first, alone but under the shadows of
 * everything, into a target of the picture's size. Their light is spread there
 * and `draw` then reads it. The shadow maps of that first pass serve `draw`
 * too. A scene whose radii all stay under half a pixel only runs `draw`. The
 * matrices of a scene with scattering surfaces are brought up to date once, and
 * no draw does it again.
 *
 * Everything changed on the scene and the renderer is put back before it
 * returns or throws.
 *
 * @param shown The visible objects of the scene, where the caller lists them.
 */
export function drawWithSubsurface(
  renderer: Pick<THREE.WebGLRenderer, "render">,
  scene: THREE.Scene,
  camera: THREE.Camera,
  draw: () => void,
  shown?: readonly THREE.Object3D[],
): void {
  const meshes: THREE.Mesh[] = [];
  if (scene.overrideMaterial === null)
    for (const object of shown ?? listShownObjects(scene))
      if (
        isMesh(object) &&
        object.layers.test(camera.layers) &&
        [object.material].flat().some((one: THREE.Material): boolean => readSubsurfaceRadius(one) > 0)
      )
        meshes.push(object);
  if (meshes.length === 0) {
    draw();
    return;
  }

  // Scattering materials exist only on a real renderer's scene from here on.
  const gl: THREE.WebGLRenderer = renderer as THREE.WebGLRenderer;
  const view: THREE.Vector4 = gl.getCurrentViewport(new THREE.Vector4());
  const follows: boolean = scene.matrixWorldAutoUpdate;
  if (follows) scene.updateMatrixWorld();
  if (camera.parent === null && camera.matrixWorldAutoUpdate)
    camera.updateMatrixWorld();
  const seen: Set<THREE.Object3D> = new Set(
    meshes.filter(
      (mesh: THREE.Mesh): boolean =>
        measureSubsurfacePixels(
          mesh,
          Math.max(...[mesh.material].flat().map(readSubsurfaceRadius)),
          camera,
          view.w,
        ) >= 0.5,
    ),
  );
  if (seen.size === 0) {
    scene.matrixWorldAutoUpdate = false;
    try {
      draw();
    } finally {
      scene.matrixWorldAutoUpdate = follows;
    }
    return;
  }

  const target: THREE.WebGLRenderTarget | null = gl.getRenderTarget();
  const face: number = gl.getActiveCubeFace();
  const level: number = gl.getActiveMipmapLevel();
  const size: THREE.Vector2 =
    target === null
      ? gl.getDrawingBufferSize(new THREE.Vector2())
      : new THREE.Vector2(target.width, target.height);
  const stage: ISubsurfaceStage = prepareSubsurfaceStage(gl, size.x, size.y);
  const shadows: THREE.WebGLShadowMap = gl.shadowMap;
  const autoUpdate: boolean = shadows.autoUpdate;
  try {
    scene.matrixWorldAutoUpdate = false;
    spread();
    shadows.autoUpdate = false;
    SUBSURFACE_UNIFORMS.subsurfaceMode.value = 2;
    SUBSURFACE_UNIFORMS.subsurfaceLight.value = stage.spread.texture;
    gl.setRenderTarget(target, face, level);
    draw();
  } finally {
    scene.matrixWorldAutoUpdate = follows;
    shadows.autoUpdate = autoUpdate;
    SUBSURFACE_UNIFORMS.subsurfaceMode.value = 0;
    SUBSURFACE_UNIFORMS.subsurfaceLight.value = null;
  }

  /** Draw the light of the scattering surfaces and blur it. */
  function spread(): void {
    const background: THREE.Scene["background"] = scene.background;
    const autoClear: boolean = gl.autoClear;
    const clear: THREE.Color = gl.getClearColor(new THREE.Color());
    const clearAlpha: number = gl.getClearAlpha();
    try {
      scene.background = null;
      gl.autoClear = true;
      gl.setClearColor(0x000000, 0);
      SUBSURFACE_UNIFORMS.subsurfaceMode.value = 1;
      for (const each of [stage.light, stage.spread]) {
        each.viewport.copy(view);
        each.scissor.copy(view);
      }
      gl.setRenderTarget(stage.light);
      drawChosenMaterials(
        gl,
        scene,
        (object: THREE.Object3D, one: THREE.Material): boolean =>
          seen.has(object) && readSubsurfaceRadius(one) > 0,
        (): void => gl.render(scene, camera),
      );

      const uniforms: Record<string, THREE.IUniform> = stage.material.uniforms;
      uniforms.uProjection!.value.copy(camera.projectionMatrix);
      uniforms.uInverseProjection!.value.copy(camera.projectionMatrixInverse);
      uniforms.uView!.value.copy(view);
      gl.setRenderTarget(stage.spread);
      gl.render(stage.frame, stage.camera);
    } finally {
      scene.background = background;
      gl.autoClear = autoClear;
      gl.setClearColor(clear, clearAlpha);
      gl.setRenderTarget(target, face, level);
    }
  }
}
