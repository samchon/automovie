import * as THREE from "three";

import type { AutoMovieRenderCollisionSource } from "../../scene/assembly/AutoMovieRenderCollisionSource";
import type { IJointedRecord } from "./IJointedRecord";
import { JOINTED } from "./JOINTED";
import { readBoundJointedParts } from "./readBoundJointedParts";
import { recordedPartsByUuid } from "./recordedPartsByUuid";

/**
 * Read surviving parts under the bound root, with the pairs and links among them.
 *
 * Return undefined when no recorded parts remain.
 */
export function readCollisionJointedBody(
  root: THREE.Object3D,
): AutoMovieRenderCollisionSource.IJointedBody | undefined {
  const record: IJointedRecord | undefined = root.userData[JOINTED];
  if (record === undefined) return undefined;
  const found: readonly (THREE.Object3D | undefined)[] =
    readBoundJointedParts(root, record)?.parts ?? resolve(record);
  const parts: readonly THREE.Object3D[] = listFound(record.parts.keys());
  if (parts.length === 0) return undefined;
  const { depths, links } = record;
  return {
    parts,
    exclusions: record.exclusions.flatMap(([i, j]) => pairOf(i, j)),
    ...(depths && {
      depths: depths.flatMap(([i, j, depth]) =>
        pairOf(i, j).map(([a, b]) => [a, b, depth] as const)),
    }),
    ...(links && { links: links.map((link) => listFound(link)) }),
    give: record.give,
  };

  function resolve({ parts }: IJointedRecord): (THREE.Object3D | undefined)[] {
    const byUuid: ReadonlyMap<string, THREE.Object3D> =
      recordedPartsByUuid(root);
    return parts.map((uuid) => byUuid.get(uuid));
  }

  function listFound(indices: Iterable<number>): THREE.Object3D[] {
    const listed: THREE.Object3D[] = [];
    for (const at of indices) {
      const part: THREE.Object3D | undefined = found[at];
      if (part !== undefined) listed.push(part);
    }
    return listed;
  }

  /** The pair, or nothing once one of its parts is gone. */
  function pairOf(
    i: number,
    j: number,
  ): readonly (readonly [THREE.Object3D, THREE.Object3D])[] {
    const first: THREE.Object3D | undefined = found[i];
    const second: THREE.Object3D | undefined = found[j];
    return first === undefined || second === undefined
      ? []
      : [[first, second]];
  }
}
