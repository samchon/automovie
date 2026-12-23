import type * as THREE from "three";

import type { ILightKind } from "./ILightKind";
import { LIGHT_KINDS } from "./LIGHT_KINDS";

/** The kind an object of a scene is a light of; null for any other object. */
export function readLightKind(object: THREE.Object3D): ILightKind | null {
  return Object.values(LIGHT_KINDS).find((kind: ILightKind): boolean => kind.is(object)) ?? null;
}
