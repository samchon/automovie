import * as THREE from "three";

import { isDrawn } from "../three-kinds/isDrawn";
import { applyAuxiliaryMaterial } from "./applyAuxiliaryMaterial";

/**
 * Run a draw whose picture shows only some of a scene's materials, under the
 * shadows of everything.
 *
 * What is left out goes from the list of the picture alone: three.js lists what
 * it will draw before it draws the shadow maps, so everything is back by then.
 * The scene is as it was before the function returns or throws.
 *
 * @param shows Whether an object shows one of its materials.
 */
export function drawChosenMaterials(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  shows: (object: THREE.Object3D, material: THREE.Material) => boolean,
  draw: () => void,
): void {
  const shadows: THREE.WebGLShadowMap = renderer.shadowMap;
  const castShadows: THREE.WebGLShadowMap["render"] = shadows.render;
  const hidden: Array<() => void> = [];
  function show(): void {
    for (const step of hidden.splice(0)) step();
  }
  try {
    scene.traverseVisible((object: THREE.Object3D): void => {
      if (isDrawn(object)) hide(object);
    });
    shadows.render = (...props: Parameters<typeof castShadows>): void => {
      show();
      castShadows.apply(shadows, props);
    };
    draw();
  } finally {
    shadows.render = castShadows;
    show();
  }

  function hide(
    object: THREE.Object3D & { material: THREE.Material | THREE.Material[] },
  ): void {
    const { material }: typeof object = object;
    if (!Array.isArray(material)) {
      if (!shows(object, material))
        hidden.push(applyAuxiliaryMaterial(object, null));
      return;
    }
    const kept: boolean[] = material.map((one: THREE.Material): boolean =>
      shows(object, one),
    );
    if (!kept.includes(false)) return;
    if (kept.includes(true)) {
      hidden.push(
        applyAuxiliaryMaterial(
          object,
          material.map((one: THREE.Material, i: number): THREE.Material =>
            kept[i]! ? one : HIDDEN,
          ),
        ),
      );
      return;
    }
    hidden.push(applyAuxiliaryMaterial(object, null));
  }
}

/** Stands for a material that is left out; three draws nothing with it. */
const HIDDEN: THREE.Material = new THREE.MeshBasicMaterial({ visible: false });
