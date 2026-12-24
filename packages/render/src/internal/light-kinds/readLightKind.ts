import type * as THREE from "three";

import { PANEL_CASTERS } from "../environment-lighting/PANEL_CASTERS";
import type { ILightKind } from "./ILightKind";
import { LIGHT_KINDS } from "./LIGHT_KINDS";

/**
 * The kind an object of a scene is a light of; null for any other object, and
 * for a light that only casts the shadow of a panel.
 */
export function readLightKind(object: THREE.Object3D): ILightKind | null {
  if (object.parent !== null && PANEL_CASTERS.get(object.parent) === object)
    return null;
  return Object.values(LIGHT_KINDS).find((kind: ILightKind): boolean => kind.is(object)) ??
    null;
}
