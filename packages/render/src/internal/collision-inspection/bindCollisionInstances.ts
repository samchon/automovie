import * as THREE from "three";
import { bindCollisionGeometry } from "./bindCollisionGeometry";
import type { AutoMovieRenderCollisionSource } from "../../scene/AutoMovieRenderCollisionSource";
import { KEY } from "./KEY";

/**
 * Record the drawn members of an instanced batch.
 *
 * @param mesh The batch the generator draws.
 * @param source Slot of every instance index and its managed group.
 */
export function bindCollisionInstances(
  mesh: THREE.InstancedMesh,
  source: AutoMovieRenderCollisionSource.IInstances,
): void {
  bindCollisionGeometry(mesh.geometry);
  mesh.userData[KEY] = { kind: "instances", source };
}
