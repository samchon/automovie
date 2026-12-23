import type { IAutoMovieRenderStyleLine } from "@automovie/interface";
import * as THREE from "three";

import { isDrawn } from "../three-kinds/isDrawn";
import type { ICartoonStage } from "./ICartoonStage";
import type { ICartoonUnit } from "./ICartoonUnit";
import { prepareCartoonBodyMaterial } from "./prepareCartoonBodyMaterial";
import { prepareCartoonStage } from "./prepareCartoonStage";

/**
 * Draw a cartoon's lines over the beauty in the renderer's current target.
 *
 * The bodies are drawn once more, into a picture of their depths and numbers,
 * without light or shadow maps. Marks, omitted detail and see-through surfaces
 * take no part. Everything changed on the scene and the renderer is put back
 * before it returns or throws.
 */
export function drawCartoonLines(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  units: readonly ICartoonUnit[],
  line: IAutoMovieRenderStyleLine,
): void {
  const target: THREE.WebGLRenderTarget | null = renderer.getRenderTarget();
  const face: number = renderer.getActiveCubeFace();
  const level: number = renderer.getActiveMipmapLevel();
  const view: THREE.Vector4 = renderer.getCurrentViewport(new THREE.Vector4());
  const size: THREE.Vector2 =
    target === null
      ? renderer.getDrawingBufferSize(new THREE.Vector2())
      : new THREE.Vector2(target.width, target.height);
  const stage: ICartoonStage = prepareCartoonStage(renderer, size.x, size.y);
  const background: THREE.Scene["background"] = scene.background;
  const autoClear: boolean = renderer.autoClear;
  const shadows: boolean = renderer.shadowMap.autoUpdate;
  const clear: THREE.Color = renderer.getClearColor(new THREE.Color());
  const clearAlpha: number = renderer.getClearAlpha();
  const numbers: Map<THREE.Object3D, number> = new Map();
  const restore: Array<() => void> = [];
  try {
    for (const { id, form, pieces } of units)
      if (form.form !== "ink" && form.form !== "omit")
        for (const mesh of pieces) {
          const { material }: THREE.Mesh = mesh;
          if ([material].flat().some((one) => one.transparent)) continue;
          numbers.set(mesh, id);
          restore.push((): void => {
            mesh.material = material;
          });
          mesh.material = Array.isArray(material)
            ? material.map(body)
            : body(material);

          function body(source: THREE.Material): THREE.Material {
            return prepareCartoonBodyMaterial(
              mesh,
              source,
              form.form === "mass",
              numbers,
            );
          }
        }
    scene.traverseVisible((object: THREE.Object3D): void => {
      if (!isDrawn(object) || numbers.has(object)) return;
      const mask: number = object.layers.mask;
      restore.push((): void => {
        object.layers.mask = mask;
      });
      object.layers.mask = 0;
    });
    scene.background = null;
    renderer.shadowMap.autoUpdate = false;
    renderer.autoClear = true;
    renderer.setClearColor(0x000000, 0);
    stage.bodies.viewport.copy(view);
    stage.bodies.scissor.copy(view);
    renderer.setRenderTarget(stage.bodies);
    renderer.render(scene, camera);

    const { uniforms }: THREE.RawShaderMaterial = stage.material;
    const perspective: boolean = camera.projectionMatrix.elements[15] === 0;
    const pixel: number = 2 / (camera.projectionMatrix.elements[5]! * view.w);
    uniforms.uSize!.value.copy(size);
    uniforms.uPixel!.value.set(perspective ? 0 : pixel, perspective ? pixel : 0);
    uniforms.uWidth!.value = line.width * view.w;
    uniforms.uStroke!.value = line.stroke;
    uniforms.uColor!.value.setRGB(line.color.r, line.color.g, line.color.b);
    renderer.autoClear = false;
    renderer.setRenderTarget(target, face, level);
    renderer.render(stage.frame, stage.camera);
  } finally {
    for (const step of restore.reverse()) step();
    scene.background = background;
    renderer.shadowMap.autoUpdate = shadows;
    renderer.autoClear = autoClear;
    renderer.setClearColor(clear, clearAlpha);
    renderer.setRenderTarget(target, face, level);
  }
}
