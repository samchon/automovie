import type * as THREE from "three";

import { isMesh } from "../three-kinds/isMesh";
import { EXPRESSION_SINK_CHANNELS } from "./EXPRESSION_SINK_CHANNELS";

interface ICompiledMorphDictionary {
  readonly folded: Map<string, number>;
  readonly sinkIndices: Int32Array;
}

const COMPILED_DICTIONARIES: WeakMap<
  Record<string, number>,
  ICompiledMorphDictionary
> = new WeakMap();

function compileMorphDictionary(
  dictionary: Record<string, number>,
): ICompiledMorphDictionary {
  const cached: ICompiledMorphDictionary | undefined =
    COMPILED_DICTIONARIES.get(dictionary);
  if (cached !== undefined) return cached;
  const folded: Map<string, number> = new Map();
  for (const name of Object.keys(dictionary)) {
    const index: number | undefined = dictionary[name];
    if (index !== undefined) folded.set(name.toLowerCase(), index);
  }
  const matched: number[] = [];
  for (const name of EXPRESSION_SINK_CHANNELS) {
    const index: number | undefined =
      dictionary[name] ?? folded.get(name.toLowerCase());
    if (index !== undefined) matched.push(index);
  }
  const compiled: ICompiledMorphDictionary = {
    folded,
    sinkIndices: Int32Array.from(matched),
  };
  COMPILED_DICTIONARIES.set(dictionary, compiled);
  return compiled;
}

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
    const { folded, sinkIndices }: ICompiledMorphDictionary =
      compileMorphDictionary(dictionary);
    const influenceCount: number = influences.length;
    for (let i: number = 0; i < sinkIndices.length; ++i) {
      const index: number = sinkIndices[i]!;
      if (index < influenceCount) influences[index] = 0;
    }
    for (const [name, weight] of weights) {
      const index: number | undefined =
        dictionary[name] ?? folded.get(name.toLowerCase());
      if (index !== undefined && index < influenceCount)
        influences[index] = weight;
    }
  });
}
