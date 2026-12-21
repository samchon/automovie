import type * as THREE from "three";

import { EXPRESSION_SINK_CHANNELS } from "./EXPRESSION_SINK_CHANNELS";

interface ICompiledMorphDictionary {
  readonly dictionary: Record<string, number>;
  readonly keys: readonly string[];
  readonly values: readonly number[];
  readonly exact: Map<string, number>;
  readonly folded: Map<string, number>;
  readonly sinkIndices: readonly number[];
}

const COMPILED_DICTIONARY_KEY: unique symbol = Symbol(
  "automovie.compiledMorphDictionary",
);

interface IMeshWithCompiledDictionary extends THREE.Mesh {
  [COMPILED_DICTIONARY_KEY]?: ICompiledMorphDictionary;
}

/**
 * Reset every expression sink channel and write the requested weights onto one
 * mesh's morph target influences, reusing the mesh-attached snapshot-validated
 * dictionary lookup table.
 */
export function applyExpressionMorphTargetsToMesh(
  mesh: THREE.Mesh,
  weights: ReadonlyMap<string, number>,
): void {
  if (
    mesh.morphTargetDictionary === undefined ||
    mesh.morphTargetInfluences === undefined
  )
    return;
  const dictionary: Record<string, number> = mesh.morphTargetDictionary;
  const influences: number[] = mesh.morphTargetInfluences;
  const { exact, folded, sinkIndices }: ICompiledMorphDictionary =
    compileMorphDictionary(mesh as IMeshWithCompiledDictionary, dictionary);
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
  mesh: IMeshWithCompiledDictionary,
  dictionary: Record<string, number>,
): ICompiledMorphDictionary {
  const cached: ICompiledMorphDictionary | undefined =
    mesh[COMPILED_DICTIONARY_KEY];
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
  if (Object.isExtensible(mesh)) {
    Object.defineProperty(mesh, COMPILED_DICTIONARY_KEY, {
      value: compiled,
      writable: true,
      enumerable: false,
      configurable: true,
    });
  }
  return compiled;
}
