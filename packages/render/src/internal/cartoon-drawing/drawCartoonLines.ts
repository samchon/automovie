import type { IAutoMovieRenderStyleLine } from "@automovie/interface";
import * as THREE from "three";

import { isDrawn } from "../three-kinds/isDrawn";
import { CARTOON_LINE_RULES } from "./CARTOON_LINE_RULES";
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
 *
 * @param style The outline.
 * @param line Its width in this view, as `readCartoonLine` gives it.
 */
export function drawCartoonLines(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  units: readonly ICartoonUnit[],
  style: IAutoMovieRenderStyleLine,
  line: THREE.Vector4,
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
              line,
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
    for (const picture of [stage.bodies, ...stage.marks]) {
      picture.viewport.copy(view);
      picture.scissor.copy(view);
    }
    renderer.setRenderTarget(stage.bodies);
    renderer.render(scene, camera);

    const { materials, marks, quad, frame, camera: still }: ICartoonStage = stage;
    const { uniforms }: THREE.RawShaderMaterial = materials[0]!;
    uniforms.uPixel!.value.set(line.z, line.w);
    uniforms.uWidth!.value = line.x;
    uniforms.uStroke!.value = line.y;
    uniforms.uStep!.value = style.step ?? CARTOON_LINE_RULES.step;
    uniforms.uCrease!.value = THREE.MathUtils.degToRad(
      style.crease ?? CARTOON_LINE_RULES.crease,
    );
    uniforms.uColor!.value.setRGB(style.color.r, style.color.g, style.color.b);
    renderer.autoClear = false;
    materials.forEach((material: THREE.RawShaderMaterial, index: number): void => {
      quad.material = material;
      uniforms.tMarks!.value = index === 0 ? null : marks[(index + 1) % 2]!.texture;
      if (index === materials.length - 1)
        renderer.setRenderTarget(target, face, level);
      else renderer.setRenderTarget(marks[index % 2]!);
      renderer.render(frame, still);
    });
  } finally {
    for (const step of restore.reverse()) step();
    scene.background = background;
    renderer.shadowMap.autoUpdate = shadows;
    renderer.autoClear = autoClear;
    renderer.setClearColor(clear, clearAlpha);
    renderer.setRenderTarget(target, face, level);
  }
}
