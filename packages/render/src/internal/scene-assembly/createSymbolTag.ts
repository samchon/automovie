import type { ISymbolTag } from "./ISymbolTag";

/**
 * Create a stateless accessor for a non-enumerable symbol marker carried
 * directly on an owned object or hook function.
 *
 * The accessor stores only an immutable `symbol` key and retains zero runtime
 * entries at module scope.
 */
export function createSymbolTag<Key extends object>(
  name: string,
): ISymbolTag<Key> {
  const key: symbol = Symbol(name);
  return {
    has: (target: Key): boolean =>
      Object.prototype.hasOwnProperty.call(target, key),
    add: (target: Key): void => {
      if (Object.prototype.hasOwnProperty.call(target, key)) return;
      Object.defineProperty(target, key, {
        value: true,
        configurable: true,
        writable: true,
        enumerable: false,
      });
    },
    delete: (target: Key): boolean =>
      delete (target as Record<symbol, boolean | undefined>)[key],
  };
}
