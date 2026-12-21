/** Snapshot-validated lookup table compiled from one mesh's `morphTargetDictionary`. */
export interface ICompiledMorphDictionary {
  readonly dictionary: Record<string, number>;
  readonly keys: readonly string[];
  readonly values: readonly number[];
  readonly exact: Map<string, number>;
  readonly folded: Map<string, number>;
  readonly sinkIndices: readonly number[];
}
