import * as THREE from "three";
import type { AutoMovieRenderCollisionSource } from "../../scene/AutoMovieRenderCollisionSource";
import type { IRecord } from "./IRecord";
import { KEY } from "./KEY";

/**
 * Read the particles recorded on a cord tube.
 *
 * @param object A visible mesh.
 * @returns The cord record, or undefined for any other surface.
 */
export function readBoundCollisionCord(object: THREE.Object3D): AutoMovieRenderCollisionSource.ICord | undefined {
  const record: IRecord | undefined = object.userData[KEY];
  return record?.kind === "cord" ? record.source : undefined;
}
