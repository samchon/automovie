import * as THREE from "three";
import { bindCollisionGeometry } from "./bindCollisionGeometry";
import type { AutoMovieRenderCollisionSource } from "../../scene/AutoMovieRenderCollisionSource";
import { KEY } from "./KEY";

/** Record generator-owned membership by instance slot. */
export function bindCollisionInstances(
  mesh: THREE.InstancedMesh,
  source: AutoMovieRenderCollisionSource.IInstances,
): void {
  bindCollisionGeometry(mesh.geometry);
  mesh.userData[KEY] = { kind: "instances", source };
}
