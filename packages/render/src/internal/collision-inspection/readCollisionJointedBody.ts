import * as THREE from "three";
import type { AutoMovieRenderCollisionSource } from "../../scene/AutoMovieRenderCollisionSource";
import type { IJointedRecord } from "./IJointedRecord";
import { JOINTED } from "./JOINTED";

/**
 * Read the jointed body recorded on a root (`bindJointedBody`).
 *
 * @param root A visible object.
 * @returns The body's parts still under the root, the excluded pairs of those
 *   parts and the give, or undefined when none was recorded or none of its
 *   parts is under the root.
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
