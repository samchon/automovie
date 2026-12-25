/** Stateless accessor for a non-enumerable symbol tag carried on an owned object. */
export interface ISymbolTag<Key extends object> {
  readonly has: (target: Key) => boolean;
  readonly add: (target: Key) => void;
  readonly delete: (target: Key) => boolean;
}
