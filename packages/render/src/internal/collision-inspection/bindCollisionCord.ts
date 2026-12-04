import * as THREE from "three";
import type { AutoMovieRenderCollisionSource } from "../../scene/AutoMovieRenderCollisionSource";
import { KEY } from "./KEY";

/**
 * Record or clear the particles of a drawn cord.
 *
 * @param object The tube mesh drawn for the cord.
 * @param source Its particles and radius, or null for a surface that is not a
 *   cord.
 */
export function bindCollisionCord(object: THREE.Object3D, source: AutoMovieRenderCollisionSource.ICord | null): void {
  if (source === null) delete object.userData[KEY];
  else object.userData[KEY] = { kind: "cord", source };
}
