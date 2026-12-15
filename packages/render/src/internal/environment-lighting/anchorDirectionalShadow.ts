import type { IAutoMovieLightShadow } from "@automovie/interface";
import * as THREE from "three";

import { DIRECTIONAL_ANCHORS } from "./DIRECTIONAL_ANCHORS";

/**
 * Keep the shadow origin fixed when a controller moves the light's parent.
 * Three updates a parent's matrixWorld before composing each child's local
 * matrix. Only translation needs the inverse. The child target follows -Z.
 */
export function anchorDirectionalShadow(
  light: THREE.DirectionalLight,
  bounds: IAutoMovieLightShadow.IDirectional | undefined,
): boolean {
  const existing = DIRECTIONAL_ANCHORS.get(light);
  if (bounds === undefined && existing === undefined) return false;
  const camera: THREE.OrthographicCamera = light.shadow.camera;
  const left: number = bounds?.left ?? -5;
  const right: number = bounds?.right ?? 5;
  const bottom: number = bounds?.bottom ?? -5;
  const top: number = bounds?.top ?? 5;
  const changed: boolean = camera.left !== left || camera.right !== right ||
      camera.bottom !== bottom || camera.top !== top;
  if (changed) {
    camera.left = left;
    camera.right = right;
    camera.bottom = bottom;
    camera.top = top;
  }
  if (bounds === undefined) {
    light.updateMatrix = existing!.update;
    DIRECTIONAL_ANCHORS.delete(light);
    return changed;
  }
  light.position.copy(bounds.anchor);
  if (existing !== undefined) existing.anchor.copy(bounds.anchor);
  else {
    const anchor: THREE.Vector3 = light.position.clone();
    const inverse: THREE.Matrix4 = new THREE.Matrix4();
    const update: () => void = light.updateMatrix;
    DIRECTIONAL_ANCHORS.set(light, { anchor, update });
    light.updateMatrix = (): void => {
      light.position.copy(anchor);
      if (light.parent !== null)
        light.position.applyMatrix4(inverse.copy(light.parent.matrixWorld).invert());
      update.call(light);
    };
  }
  return changed;
}
