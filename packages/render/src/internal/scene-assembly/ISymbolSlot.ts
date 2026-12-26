/** Stateless accessor for a non-enumerable symbol slot carried on an owned object. */
export interface ISymbolSlot<Key extends object, Value> {
  readonly get: (target: Key) => Value | undefined;
  readonly has: (target: Key) => boolean;
  readonly set: (target: Key, value: Value) => void;
  readonly delete: (target: Key) => boolean;
}
