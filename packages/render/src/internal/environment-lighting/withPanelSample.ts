import * as THREE from "three";

import { listShownObjects } from "../scene-assembly/listShownObjects";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import { isRectAreaLight } from "../three-kinds/isRectAreaLight";
import { PANEL_CASTERS } from "./PANEL_CASTERS";
import { SHADOW_SOURCES } from "./SHADOW_SOURCES";

/**
 * Draw sample `index` of `count` of a frame, with the caster of each area light
 * at another point of its panel.
 *
 * The frame is the mean of its samples, so a panel softens a shadow by its own
 * shape: a narrow one along its length and hardly across it. The points are
 * additive recurrences, even over the panel after any count of them, and the
 * first is the centre. The longer side takes the square root of two, since the
 * samples of a lens already go by the golden ratio. Each point stands for its own
 * part of the panel, so the soft filter reads a disc of the panel's area over the
 * count. A frame of one sample keeps the centre and the disc of the whole panel.
 *
 * A panel ignores its scale, and so do its points.
 *
 * @param shown The visible objects of the scene, where the caller lists them.
 */
export function withPanelSample(
  scene: THREE.Object3D,
  index: number,
  count: number,
  draw: () => void,
  shown: readonly THREE.Object3D[] = listShownObjects(scene),
): void {
  const restores: (() => void)[] = [];
  try {
    for (const light of shown) {
      if (!isRectAreaLight(light)) continue;
      const caster: THREE.PointLight | undefined = PANEL_CASTERS.get(light);
      if (caster === undefined || !caster.castShadow) continue;
      const place: THREE.Vector3 = caster.position.clone();
      const source: { size: number } | undefined = SHADOW_SOURCES.get(
        caster.shadow,
      );
      const size: number = source?.size ?? 0;
      restores.push((): void => {
        caster.position.copy(place);
        updateWorldPlacement(caster);
        if (source !== undefined) source.size = size;
      });
      updateWorldPlacement(light);
      const [across, up]: readonly [number, number] =
        light.width >= light.height ? [ROOT_TWO, GOLDEN] : [GOLDEN, ROOT_TWO];
      caster.position
        .set(
          (((0.5 + index * across) % 1) - 0.5) * light.width,
          (((0.5 + index * up) % 1) - 0.5) * light.height,
          0,
        )
        .applyMatrix4(new THREE.Matrix4().extractRotation(light.matrixWorld))
        .add(new THREE.Vector3().setFromMatrixPosition(light.matrixWorld))
        .applyMatrix4(light.matrixWorld.clone().invert());
      updateWorldPlacement(caster);
      if (source !== undefined) source.size = size / Math.sqrt(count);
    }
    draw();
  } finally {
    for (const restore of restores) restore();
  }
}

/** Steps of the two recurrences: the fractions of the numbers they are named by. */
const ROOT_TWO: number = Math.SQRT2 - 1;
const GOLDEN: number = (Math.sqrt(5) - 1) / 2;
