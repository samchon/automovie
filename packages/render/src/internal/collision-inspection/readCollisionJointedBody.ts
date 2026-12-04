import * as THREE from "three";
import type { AutoMovieRenderCollisionSource } from "../../scene/AutoMovieRenderCollisionSource";
import type { IJointedRecord } from "./IJointedRecord";
import { JOINTED } from "./JOINTED";

/**
 * Read surviving parts and exclusions under the bound root.
 *
 * Return undefined when no recorded parts remain.
 */
export function readCollisionJointedBody(root: THREE.Object3D): AutoMovieRenderCollisionSource.IJointedBody | undefined {
  const record: IJointedRecord | undefined = root.userData[JOINTED];
  if (record === undefined) return undefined;
  const byUuid: Map<string, THREE.Object3D> = new Map();
  root.traverse((object: THREE.Object3D): void => {
    byUuid.set(object.uuid, object);
  });
  const found: (THREE.Object3D | undefined)[] = record.parts.map(
    (uuid: string): THREE.Object3D | undefined => byUuid.get(uuid),
  );
  const parts: THREE.Object3D[] = found.filter(
    (part: THREE.Object3D | undefined): part is THREE.Object3D =>
      part !== undefined,
  );
  if (parts.length === 0) return undefined;
  const exclusions: [THREE.Object3D, THREE.Object3D][] = [];
  for (const [i, j] of record.exclusions) {
    const first: THREE.Object3D | undefined = found[i];
    const second: THREE.Object3D | undefined = found[j];
    if (first !== undefined && second !== undefined)
      exclusions.push([first, second]);
  }
  return { parts, exclusions, give: record.give };
}
