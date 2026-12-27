import * as THREE from "three";

import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/material/IAutoMovieRenderMaterialShaderPatch";
import { drawsOpaque } from "../collision-inspection/drawsOpaque";
import { addRenderShaderPatch } from "../material-textures/addRenderShaderPatch";
import { readMaterialShaderPatches } from "../material-textures/readMaterialShaderPatches";
import { drawChosenMaterials } from "../raster-processing/drawChosenMaterials";
import { listShownObjects } from "../scene-assembly/listShownObjects";
import { isDrawn } from "../three-kinds/isDrawn";
import { isShaderMaterial } from "../three-kinds/isShaderMaterial";
import type { IFilmHaze } from "./IFilmHaze";
import { readSceneMedia } from "./readSceneMedia";

/**
 * Draw a scene and march its media, so that haze runs to a surface that shows
 * what is behind it and on behind it by its own way.
 *
 * The march knows one depth of each pixel. It therefore runs when the opaque
 * surfaces are drawn, and the others are drawn over the marched picture, each
 * with the haze up to itself (`createHazePatch`). A window neither dims what it
 * shows by the haze of the whole way twice nor loses the haze behind it. No
 * surface is drawn twice, and the shadow maps are drawn once.
 *
 * A scene in clear air, or without such a surface, is drawn in one go. So is a
 * surface with a program of its own or a blending other than over and added,
 * which keeps the haze of what lies behind it.
 *
 * @param march Marches the media over the picture that is drawn.
 * @param shown The visible objects of the scene, where the caller lists them.
 */
export function drawThroughMedium(
  renderer: Pick<THREE.WebGLRenderer, "render">,
  scene: THREE.Scene,
  camera: THREE.Camera,
  march: (shown?: readonly THREE.Object3D[]) => IFilmHaze | null,
  shown?: readonly THREE.Object3D[],
): void {
  const late: Set<THREE.Material> = new Set();
  if (readSceneMedia(scene).length > 0)
    for (const object of shown ?? listShownObjects(scene))
      if (isDrawn(object) && object.layers.test(camera.layers))
        for (const material of [object.material].flat())
          if (takesHaze(material)) late.add(material);
  if (late.size === 0) {
    renderer.render(scene, camera);
    march(shown);
    return;
  }

  // The renderer of a film is whole from here on.
  const gl: THREE.WebGLRenderer = renderer as THREE.WebGLRenderer;
  drawChosenMaterials(
    gl,
    scene,
    (_: THREE.Object3D, one: THREE.Material): boolean => !late.has(one),
    (): void => gl.render(scene, camera),
  );
  const haze: IFilmHaze | null = march(shown);
  if (haze === null) throw new Error("The media of a scene were not marched");
  for (const material of late) {
    const patch: IAutoMovieRenderMaterialShaderPatch =
      material.blending === THREE.AdditiveBlending ? haze.added : haze.over;
    if (!readMaterialShaderPatches(material).includes(patch))
      addRenderShaderPatch(material, patch);
  }
  const { background, backgroundIntensity }: THREE.Scene = scene;
  const autoClear: boolean = gl.autoClear;
  const autoUpdate: boolean = gl.shadowMap.autoUpdate;
  const { automovieHazeOn, automovieHazeLight }: IFilmHaze.ICells = haze.cells;
  try {
    // What a transmissive surface shows is the background of this draw.
    scene.background = haze.picture;
    scene.backgroundIntensity = 1;
    gl.autoClear = false;
    gl.shadowMap.autoUpdate = false;
    automovieHazeOn.value = 1;
    automovieHazeLight.value = haze.light;
    drawChosenMaterials(
      gl,
      scene,
      (_: THREE.Object3D, one: THREE.Material): boolean => late.has(one),
      (): void => gl.render(scene, camera),
    );
  } finally {
    automovieHazeOn.value = 0;
    automovieHazeLight.value = null;
    gl.shadowMap.autoUpdate = autoUpdate;
    gl.autoClear = autoClear;
    scene.background = background;
    scene.backgroundIntensity = backgroundIntensity;
  }
}

/** Whether a surface shows what is behind it and can be given its own haze. */
function takesHaze(material: THREE.Material): boolean {
  return (
    !drawsOpaque(material) &&
    !isShaderMaterial(material) &&
    (material.blending === THREE.NormalBlending ||
      material.blending === THREE.AdditiveBlending) &&
    (material.onBeforeCompile === THREE.Material.prototype.onBeforeCompile ||
      readMaterialShaderPatches(material).length > 0)
  );
}
