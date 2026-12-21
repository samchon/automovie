import type * as THREE from "three";

import { EXPRESSION_SINK_CHANNELS } from "./EXPRESSION_SINK_CHANNELS";
import type { ICompiledMorphDictionary } from "./ICompiledMorphDictionary";

/**
 * Reset every expression sink channel and write the requested weights onto one
 * mesh's morph target influences.
 *
 * When the owning preparation stage supplies `compiled`, snapshot-validated
 * dictionary lookup tables are retained inside that stage rather than in any
 * hidden module cache or `defineProperty` stash on the mesh.
 */
export function applyExpressionMorphTargetsToMesh(
  mesh: THREE.Mesh,
  weights: ReadonlyMap<string, number>,
  compiled?: Map<THREE.Mesh, ICompiledMorphDictionary>,
): void {
  if (
    mesh.morphTargetDictionary === undefined ||
    mesh.morphTargetInfluences === undefined
  )
    return;
  const dictionary: Record<string, number> = mesh.morphTargetDictionary;
  const influences: number[] = mesh.morphTargetInfluences;
  const { exact, folded, sinkIndices }: ICompiledMorphDictionary =
    compileMorphDictionary(mesh, dictionary, compiled);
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
}

function matchesSnapshot(
  dictionary: Record<string, number>,
  cached: ICompiledMorphDictionary,
): boolean {
  if (cached.dictionary !== dictionary) return false;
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
  mesh: THREE.Mesh,
  dictionary: Record<string, number>,
  cache?: Map<THREE.Mesh, ICompiledMorphDictionary>,
): ICompiledMorphDictionary {
  const cached: ICompiledMorphDictionary | undefined = cache?.get(mesh);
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
    dictionary,
    keys,
    values,
    exact,
    folded,
    sinkIndices: matched,
  };
  cache?.set(mesh, compiled);
  return compiled;
}
