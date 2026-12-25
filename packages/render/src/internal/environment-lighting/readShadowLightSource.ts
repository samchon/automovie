import type { IAutoMovieLight } from "@automovie/interface";
import type * as THREE from "three";

import type { ILightKind } from "../light-kinds/ILightKind";
import { readLightKind } from "../light-kinds/readLightKind";

/**
 * Name one light of a scene for the shadow admission, by the identity the
 * caller gives. `castShadow` states whether it takes part, hidden or not. Any
 * object that is no light with a shadow gives null.
 */
export function readShadowLightSource(
  id: string,
  object: THREE.Object3D,
): Pick<IAutoMovieLight, "id" | "type" | "castShadow"> | null {
  const kind: ILightKind | null = readLightKind(object);
  return kind === null || kind.filters.length === 0
    ? null
    : {
        id,
        type: kind.type,
        castShadow: kind.caster(object as THREE.Light)?.castShadow ?? false,
      };
}
