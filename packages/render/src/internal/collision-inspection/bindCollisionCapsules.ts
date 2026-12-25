import * as THREE from "three";

import type { AutoMovieRenderCollisionSource } from "../../scene/assembly/AutoMovieRenderCollisionSource";
import { KEY } from "./KEY";

/** Record the round solids that enclose a drawn surface. Clear the record with null. */
export function bindCollisionCapsules(
  object: THREE.Object3D,
  source: AutoMovieRenderCollisionSource.ICapsules | null,
): void {
  if (source === null) delete object.userData[KEY];
  else object.userData[KEY] = { kind: "capsules", source };
}
