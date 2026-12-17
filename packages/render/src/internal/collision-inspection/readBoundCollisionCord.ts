import * as THREE from "three";

import type { AutoMovieRenderCollisionSource } from "../../scene/assembly/AutoMovieRenderCollisionSource";
import type { IRecord } from "./IRecord";
import { KEY } from "./KEY";

/** Read drawn cord particles, or undefined for unbound objects. */
export function readBoundCollisionCord(
  object: THREE.Object3D,
): AutoMovieRenderCollisionSource.ICord | undefined {
  const record: IRecord | undefined = object.userData[KEY];
  return record?.kind === "cord" ? record.source : undefined;
}
