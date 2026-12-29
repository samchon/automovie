import type { IAutoMovieRenderStyleCartoon } from "@automovie/interface";
import * as THREE from "three";

import { DIRECT_FAULTS } from "../draw-faults/DIRECT_FAULTS";
import { startSurfaceDrawing } from "../draw-faults/startSurfaceDrawing";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import type { ICartoonUnit } from "./ICartoonUnit";
import { collectCartoonUnits } from "./collectCartoonUnits";
import { disposeCartoonStage } from "./disposeCartoonStage";
import { drawCartoonLines } from "./drawCartoonLines";
import { prepareCartoonLook } from "./prepareCartoonLook";
import { prepareCartoonNormals } from "./prepareCartoonNormals";
import { readCartoonLine } from "./readCartoonLine";

/**
 * Draw a scene as a cartoon into the renderer's current target.
 *
 * The meshes wear their cartoon copies for this draw alone, so guide passes,
 * masks, picks and a later realistic picture read the scene as it was built.
 * Light does not spread under a surface and strands are not blended here, because
 * flat colour has neither.
 */
export function drawCartoonScene(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  style: IAutoMovieRenderStyleCartoon,
): void {
  try {
    draw(renderer, scene, camera, style);
  } catch (error) {
    restoreRenderModeState([(): void => disposeCartoonStage(renderer)], {
      error,
    });
  }
}

function draw(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  style: IAutoMovieRenderStyleCartoon,
): void {
  const report: ReturnType<typeof startSurfaceDrawing> = startSurfaceDrawing(
    scene,
  );
  const units: ICartoonUnit[] = collectCartoonUnits(scene, camera);
  const line: THREE.Vector4 = readCartoonLine(
    camera,
    renderer.getCurrentViewport(new THREE.Vector4()).w,
    style.line,
  );
  const restore: Array<() => void> = [];
  try {
    for (const unit of units) {
      const form: ICartoonUnit["form"]["form"] = unit.form.form;
      const smoothed: boolean = prepareCartoonNormals(unit, report);
      for (const mesh of unit.pieces) {
        if (DIRECT_FAULTS.has(mesh)) DIRECT_FAULTS.delete(mesh);
        if (form === "omit") {
          const mask: number = mesh.layers.mask;
          restore.push((): void => {
            mesh.layers.mask = mask;
          });
          mesh.layers.mask = 0;
          continue;
        }
        const { material }: THREE.Mesh = mesh;
        const look = (source: THREE.Material): THREE.Material =>
          prepareCartoonLook(mesh, source, form, smoothed, style, line, report);
        restore.push((): void => {
          mesh.material = material;
        });
        mesh.material = Array.isArray(material)
          ? material.map(look)
          : look(material);
      }
    }
    renderer.render(scene, camera);
  } finally {
    for (const step of restore.reverse()) step();
  }
  if (style.line !== null)
    drawCartoonLines(renderer, scene, camera, units, style.line, line, report);
  else disposeCartoonStage(renderer);
}
