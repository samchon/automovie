import type {
  IAutoMovieLight,
  IAutoMovieSceneShadows,
} from "@automovie/interface";
import type * as THREE from "three";

import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { LIGHT_KINDS } from "../light-kinds/LIGHT_KINDS";
import { readShadowLightSource } from "./readShadowLightSource";

/**
 * Leave on each light whether the picture lacks its shadow, because three.js does
 * not draw the filter of the scene for its kind.
 *
 * Such a light is drawn all the same, without a shadow. A null policy draws no
 * shadow map, so nothing is missing.
 */
export function nameUndrawnShadows(
  scene: THREE.Scene,
  shadows: IAutoMovieSceneShadows | null,
): void {
  scene.traverse((object: THREE.Object3D): void => {
    const light: Pick<IAutoMovieLight, "type" | "castShadow"> | null = readShadowLightSource(object.name, object);
    if (light === null) return;
    clearDrawFaults(object, CODE);
    if (!shadows?.enabled || !light.castShadow || !object.visible) return;
    const { filters } = LIGHT_KINDS[light.type];
    if (!filters.includes(shadows.type)) setDrawFault(object, {
      code: CODE,
      message: `The ${light.type} light "${object.name}" is drawn without its shadow: the filter "${shadows.type}" of the scene is not drawn for this kind, only ${filters.join(", ")}.`,
    });
  });
}

const CODE: string = "shadow-undrawn";
