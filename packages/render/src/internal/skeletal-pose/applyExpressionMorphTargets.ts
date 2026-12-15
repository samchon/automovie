import type * as THREE from "three";

import { isMesh } from "../three-kinds/isMesh";
import { EXPRESSION_SINK_CHANNELS } from "./EXPRESSION_SINK_CHANNELS";

interface ICompiledMorphDictionary {
  readonly keys: readonly string[];
  readonly values: readonly number[];
  readonly exact: Map<string, number>;
  readonly folded: Map<string, number>;
  readonly sinkIndices: Int32Array;
}

const COMPILED_DICTIONARIES: WeakMap<
  Record<string, number>,
  ICompiledMorphDictionary
> = new WeakMap();

function matchesSnapshot(
  dictionary: Record<string, number>,
  cached: ICompiledMorphDictionary,
): boolean {
  const keys: readonly string[] = cached.keys;
  const values: readonly number[] = cached.values;
  let count: number = 0;
  for (const key in dictionary) {
    if (!Object.prototype.hasOwnProperty.call(dictionary, key)) continue;
    if (
      count >= keys.length ||
      keys[count] !== key ||
      !Object.is(values[count], dictionary[key])
    )
      return false;
    count += 1;
  }
  return count === keys.length;
}

function compileMorphDictionary(
  dictionary: Record<string, number>,
): ICompiledMorphDictionary {
  const cached: ICompiledMorphDictionary | undefined =
    COMPILED_DICTIONARIES.get(dictionary);
  if (cached !== undefined && matchesSnapshot(dictionary, cached))
    return cached;
  const keys: string[] = [];
  const values: number[] = [];
  const exact: Map<string, number> = new Map();
  const folded: Map<string, number> = new Map();
  for (const name in dictionary) {
    if (!Object.prototype.hasOwnProperty.call(dictionary, name)) continue;
    const index: number | undefined = dictionary[name];
    keys.push(name);
    values.push(index as number);
    if (index !== undefined) {
      exact.set(name, index);
      folded.set(name.toLowerCase(), index);
    }
  }
  const matched: number[] = [];
  for (const name of EXPRESSION_SINK_CHANNELS) {
    const index: number | undefined =
      exact.get(name) ?? folded.get(name.toLowerCase());
    if (index !== undefined && Number.isInteger(index) && index >= 0)
      matched.push(index);
  }
  const compiled: ICompiledMorphDictionary = {
    keys,
    values,
    exact,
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
    const { exact, folded, sinkIndices }: ICompiledMorphDictionary =
      compileMorphDictionary(dictionary);
    const influenceCount: number = influences.length;
    for (let i: number = 0; i < sinkIndices.length; ++i) {
      const index: number = sinkIndices[i]!;
      if (index < influenceCount) influences[index] = 0;
    }
    for (const [name, weight] of weights) {
      const index: number | undefined =
        exact.get(name) ?? folded.get(name.toLowerCase());
      if (
        index !== undefined &&
        Number.isInteger(index) &&
        index >= 0 &&
        index < influenceCount
      )
        influences[index] = weight;
    }
  });
}
