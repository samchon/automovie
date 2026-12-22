/** A map whose keys are equal when their parts are, in order. */
export interface ITupleMap<V> {
  /** Read the value of an equal key. */
  readonly get: (key: ITupleMap.Key) => V | undefined;

  /** Hold a value, in place of the one an equal key has. */
  readonly set: (key: ITupleMap.Key, value: V) => void;

  /** Read the values in the order in which their keys were first set. */
  readonly values: () => readonly V[];
}
export namespace ITupleMap {
  /** The parts of one key. A shorter key is a different key. */
  export type Key = readonly (string | number | null)[];
}
