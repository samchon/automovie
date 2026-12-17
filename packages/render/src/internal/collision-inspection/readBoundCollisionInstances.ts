import * as THREE from "three";

import type { AutoMovieRenderCollisionSource } from "../../scene/assembly/AutoMovieRenderCollisionSource";
import type { IRecord } from "./IRecord";
import { KEY } from "./KEY";

/** Read drawn instance membership, or undefined for unbound batches. */
export function readBoundCollisionInstances(
  mesh: THREE.InstancedMesh,
): AutoMovieRenderCollisionSource.IInstances | undefined {
  const record: IRecord | undefined = mesh.userData[KEY];
  return record?.kind === "instances" ? record.source : undefined;
}
