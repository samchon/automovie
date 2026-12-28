import type {
  IAutoMovieRenderStyleInk,
  IAutoMovieRenderStyleLine,
} from "@automovie/interface";
import * as THREE from "three";

import type { startSurfaceDrawing } from "../draw-faults/startSurfaceDrawing";
import { applyAuxiliaryMaterial } from "../raster-processing/applyAuxiliaryMaterial";
import { isDrawn } from "../three-kinds/isDrawn";
import { CARTOON_LINE_RULES } from "./CARTOON_LINE_RULES";
import type { ICartoonStage } from "./ICartoonStage";
import type { ICartoonUnit } from "./ICartoonUnit";
import { planCartoonTile } from "./planCartoonTile";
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
 * @param report Name the camera of a limited crop in this draw.
 */
export function drawCartoonLines(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  units: readonly ICartoonUnit[],
  style: IAutoMovieRenderStyleLine,
  line: THREE.Vector4,
  report: ReturnType<typeof startSurfaceDrawing>,
): void {
  const target: THREE.WebGLRenderTarget | null = renderer.getRenderTarget();
  const face: number = renderer.getActiveCubeFace();
  const level: number = renderer.getActiveMipmapLevel();
  const view: THREE.Vector4 = renderer.getCurrentViewport(new THREE.Vector4());
  const size: THREE.Vector2 =
    target === null
      ? renderer.getDrawingBufferSize(new THREE.Vector2())
      : new THREE.Vector2(target.width, target.height);
  let slots: number = 0;
  if (units.some((unit) => unit.hasInk))
    for (const unit of units) slots += unit.slots;
  const stage: ICartoonStage = prepareCartoonStage(
    renderer,
    size.x,
    size.y,
    slots,
  );
  const background: THREE.Scene["background"] = scene.background;
  const autoClear: boolean = renderer.autoClear;
  const shadows: boolean = renderer.shadowMap.autoUpdate;
  const sort: boolean = renderer.sortObjects;
  const clear: THREE.Color = renderer.getClearColor(new THREE.Color());
  const clearAlpha: number = renderer.getClearAlpha();
  const numbers: Map<THREE.Object3D, number> = new Map();
  const restore: Array<() => void> = [];
  let slot: number = 1;
  let widest: number = line.x;
  /** Whether the palette differs from the one that the last picture left. */
  let inked: boolean = false;
  try {
    for (const { id, form, pieces } of units)
      if (form.form !== "ink" && form.form !== "omit")
        for (const mesh of pieces) {
          const { material }: THREE.Mesh = mesh;
          const ink: THREE.DataTexture | null = stage.ink;
          numbers.set(mesh, ink === null ? id : Math.sign(id) * slot);
          restore.push(
            applyAuxiliaryMaterial(
              mesh,
              Array.isArray(material) ? material.map(body) : body(material),
            ),
          );

          function body(source: THREE.Material): THREE.Material {
        if (ink !== null) {
          const { width, changed } = writeInk(
            ink,
            slot++,
            id,
            source.userData.automovieCartoonInk,
            style,
            line.x,
          );
          widest = Math.max(widest, width);
          inked ||= changed;
        }
        if (source.transparent || !source.visible) return stage.hidden;
        return prepareCartoonBodyMaterial(
          mesh,
          source,
          form.form === "mass",
          numbers,
          line,
          ink !== null,
        );
      }
        }
    scene.traverseVisible((object: THREE.Object3D): void => {
      if (!isDrawn(object) || numbers.has(object)) return;
      restore.push(applyAuxiliaryMaterial(object, null));
    });
    scene.background = null;
    if (stage.ink !== null) {
      if (inked || stage.ink.version === 0) stage.ink.needsUpdate = true;
      // With the usual less-or-equal depth test, a tie belongs to the last
      // primitive in scene and group order, independent of program reuse.
      renderer.sortObjects = false;
    }
    renderer.shadowMap.autoUpdate = false;
    renderer.autoClear = true;
    renderer.setClearColor(0x000000, 0);
    const tile = planCartoonTile(
      camera,
      view,
      widest,
      renderer.capabilities?.maxTextureSize ?? Infinity,
      report,
    );
    const area: THREE.Vector4 = tile?.viewport ?? view;
    if (tile !== null) size.set(area.z, area.w);
    for (const picture of [stage.bodies, ...stage.marks]) {
      picture.setSize(size.x, size.y);
      picture.viewport.copy(area);
      picture.scissor.copy(area);
    }
    renderer.setRenderTarget(stage.bodies);
    if (tile === null) renderer.render(scene, camera);
    else {
      const { projectionMatrix, projectionMatrixInverse } = camera;
      try {
        camera.projectionMatrix = tile.projection;
        camera.projectionMatrixInverse = tile.projection.clone().invert();
        renderer.render(scene, camera);
      } finally {
        camera.projectionMatrix = projectionMatrix;
        camera.projectionMatrixInverse = projectionMatrixInverse;
      }
    }

    const { materials, marks, quad, frame, camera: still }: ICartoonStage = stage;
    const { uniforms }: THREE.RawShaderMaterial = materials[0]!;
    uniforms.uBounds!.value.set(
      Math.max(0, area.x),
      Math.max(0, area.y),
      Math.min(size.x, area.x + area.z) - 1,
      Math.min(size.y, area.y + area.w) - 1,
    );
    if (tile === null) uniforms.uTile!.value.set(0, 0);
    else uniforms.uTile!.value.copy(tile.offset);
    uniforms.uWidest!.value = widest;
    uniforms.uPixel!.value.set(line.z, line.w);
    uniforms.uWidth!.value = line.x;
    uniforms.uStroke!.value = line.y;
    uniforms.uStep!.value = style.step ?? CARTOON_LINE_RULES.step;
    uniforms.uCrease!.value = THREE.MathUtils.degToRad(
      style.crease ?? CARTOON_LINE_RULES.crease,
    );
    uniforms.uColor!.value.setRGB(style.color.r, style.color.g, style.color.b);
    renderer.autoClear = false;
    materials.forEach((
      material: THREE.RawShaderMaterial,
      index: number,
    ): void => {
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
    renderer.sortObjects = sort;
    renderer.shadowMap.autoUpdate = shadows;
    renderer.autoClear = autoClear;
    renderer.setClearColor(clear, clearAlpha);
    renderer.setRenderTarget(target, face, level);
  }
}

/**
 * Record a slot's physical body, switches, screen width and multiplier.
 * The maximum share is the one in the public line contract. Each pair is
 * indexed from one so that the cleared background needs no palette entry.
 *
 * @returns The slot's width, and whether the palette held anything else there.
 */
function writeInk(
  target: THREE.DataTexture,
  slot: number,
  id: number,
  ink: IAutoMovieRenderStyleInk | undefined,
  style: IAutoMovieRenderStyleLine,
  width: number,
): { width: number; changed: boolean } {
  const scaled: number = width *
    Math.min(ink?.widthScale ?? 1, 0.02 / style.width);
  const { r, g, b } = ink?.color ?? style.color;
  const data: Float32Array = target.image.data as Float32Array;
  const offset: number = 8 * (slot - 1);
  let changed: boolean = false;
  for (const [index, value] of [
    id,
    Number(ink?.silhouette !== false),
    Number(ink?.depth !== false),
    Number(ink?.crease !== false),
    r,
    g,
    b,
    scaled,
  ].entries()) {
    const single: number = Math.fround(value);
    if (data[offset + index] === single) continue;
    data[offset + index] = single;
    changed = true;
  }
  return { width: scaled, changed };
}
