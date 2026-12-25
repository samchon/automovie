import type { IAutoMovieLightShadow } from "@automovie/interface";
import * as THREE from "three";

import { DIRECTIONAL_ANCHORS } from "./DIRECTIONAL_ANCHORS";
import { FittedSunShadow } from "./FittedSunShadow";
import type { IDirectionalAnchor } from "./IDirectionalAnchor";
import { installSunShadowParts } from "./installSunShadowParts";

/**
 * Place the view of a directional light's shadow, and return whether the view
 * of a fixed one changed.
 *
 * Declared bounds fix it in the world. A casting light without them is drawn as
 * a sun of three.js, whose maps follow each camera (`FittedSunShadow`). In both
 * cases the light stands at a place in the world whatever moves its parent:
 * three.js updates a parent's matrixWorld before composing each child's local
 * matrix, so only the translation needs the inverse. The child target follows
 * -Z.
 */
export function anchorDirectionalShadow(
  light: THREE.DirectionalLight,
  bounds: IAutoMovieLightShadow.IDirectional | undefined,
): boolean {
  const fitted: boolean = light.castShadow && bounds === undefined;
  if (fitted !== light.shadow instanceof FittedSunShadow) {
    light.shadow.dispose();
    if (fitted) installSunShadowParts();
    // three.js reads the flag of its sun before that of a directional light.
    Object.assign(light, {
      shadow: fitted
        ? new FittedSunShadow()
        : new THREE.DirectionalLight().shadow,
      isSunLight: fitted,
    });
  }
  hold(light, fitted ? null : bounds?.anchor);
  if (fitted) return false;
  const camera: THREE.OrthographicCamera = light.shadow.camera;
  const { left = -5, right = 5, bottom = -5, top = 5 } = bounds ?? {};
  if (
    camera.left === left &&
    camera.right === right &&
    camera.bottom === bottom &&
    camera.top === top
  )
    return false;
  Object.assign(camera, { left, right, bottom, top });
  return true;
}

/** Hold a light at a place in the world, against its light (null) or not at all. */
function hold(
  light: THREE.DirectionalLight,
  place: IAutoMovieLightShadow.IDirectional["anchor"] | null | undefined,
): void {
  const existing: IDirectionalAnchor | undefined = DIRECTIONAL_ANCHORS.get(
    light,
  );
  if (place === undefined) {
    if (existing === undefined) return;
    light.updateMatrix = existing.update;
    DIRECTIONAL_ANCHORS.delete(light);
    return;
  }
  const anchor: THREE.Vector3 | null = place === null
    ? null
    : new THREE.Vector3().copy(place);
  if (existing !== undefined) {
    existing.anchor = anchor;
    return;
  }
  const held: IDirectionalAnchor = { anchor, update: light.updateMatrix };
  const inverse: THREE.Matrix4 = new THREE.Matrix4();
  DIRECTIONAL_ANCHORS.set(light, held);
  light.updateMatrix = (): void => {
    const parent: THREE.Matrix4 | null = light.parent?.matrixWorld ?? null;
    if (held.anchor !== null) light.position.copy(held.anchor);
    else {
      light.position.set(0, 0, 1).applyQuaternion(light.quaternion);
      if (parent !== null) light.position.transformDirection(parent);
    }
    if (parent !== null)
      light.position.applyMatrix4(inverse.copy(parent).invert());
    held.update.call(light);
  };
}
