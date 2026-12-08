import type * as THREE from "three";

import { isMesh } from "../three-kinds/isMesh";
import { EXPRESSION_SINK_CHANNELS } from "./EXPRESSION_SINK_CHANNELS";

/**
 * Reset every sink channel and write the weights onto each morph target under
 * `root` whose name matches exactly or case-insensitively; a mesh without morph
 * targets is skipped.
 */
export function applyExpressionMorphTargets(
  root: THREE.Object3D,
  weights: ReadonlyMap<string, number>,
): void {
  root.traverse((object: THREE.Object3D<THREE.Object3DEventMap>): void => {
    if (!isMesh(object)) return;
    const mesh: THREE.Mesh = object;
    if (
      mesh.morphTargetDictionary === undefined ||
      mesh.morphTargetInfluences === undefined
    )
      return;

    const dictionary: Record<string, number> = mesh.morphTargetDictionary;
    const influences: number[] = mesh.morphTargetInfluences;
    const folded: Map<string, number> = new Map(
      Object.entries(dictionary).map(
        ([name, index]: [string, number]): [string, number] => [
          name.toLowerCase(),
          index,
        ],
      ),
    );
    function setInfluence(name: string, weight: number): void {
      const index: number | undefined =
        dictionary[name] ?? folded.get(name.toLowerCase());
      if (index !== undefined && index < influences.length)
        influences[index] = weight;
    }

    for (const name of EXPRESSION_SINK_CHANNELS) setInfluence(name, 0);
    for (const [name, weight] of weights) setInfluence(name, weight);
  });
}
