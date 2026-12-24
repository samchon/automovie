import * as THREE from "three";

import type { AutoMovieRenderCollisionSource } from "../../scene/assembly/AutoMovieRenderCollisionSource";
import type { IRecord } from "./IRecord";
import { KEY } from "./KEY";

/** The round solids that enclose a drawn surface, or undefined without a record. */
export function readBoundCollisionCapsules(
  object: THREE.Object3D,
): AutoMovieRenderCollisionSource.ICapsules | undefined {
  const record: IRecord | undefined = object.userData[KEY];
  return record?.kind === "capsules" ? record.source : undefined;
}
