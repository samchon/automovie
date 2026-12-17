import * as THREE from "three";

import type { AutoMovieRenderCollisionSource } from "../../scene/assembly/AutoMovieRenderCollisionSource";
import { KEY } from "./KEY";

/** Record drawn cord particles and radius. Clear the record with null. */
export function bindCollisionCord(
  object: THREE.Object3D,
  source: AutoMovieRenderCollisionSource.ICord | null,
): void {
  if (source === null) delete object.userData[KEY];
  else object.userData[KEY] = { kind: "cord", source };
}
