import * as THREE from "three";
import type { AutoMovieRenderCollisionSource } from "../../scene/AutoMovieRenderCollisionSource";
import type { IRecord } from "./IRecord";
import { KEY } from "./KEY";

/**
 * Read the drawn members recorded on an instanced batch.
 *
 * @param mesh A visible instanced mesh.
 * @returns The generator record, or undefined for an anonymous batch.
 */
export function readBoundCollisionInstances(mesh: THREE.InstancedMesh): AutoMovieRenderCollisionSource.IInstances | undefined {
  const record: IRecord | undefined = mesh.userData[KEY];
  return record?.kind === "instances" ? record.source : undefined;
}
