import * as THREE from "three";

import type { AutoMovieRenderCollisionSource } from "../../scene/assembly/AutoMovieRenderCollisionSource";
import { KEY } from "./KEY";
import { bindCollisionGeometry } from "./bindCollisionGeometry";

/** Record generator-owned membership by instance slot. */
export function bindCollisionInstances(
  mesh: THREE.InstancedMesh,
  source: AutoMovieRenderCollisionSource.IInstances,
): void {
  bindCollisionGeometry(mesh.geometry);
  mesh.userData[KEY] = { kind: "instances", source };
}
