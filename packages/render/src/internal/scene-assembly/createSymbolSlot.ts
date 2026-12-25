import type { ISymbolSlot } from "./ISymbolSlot";

/**
 * Create a stateless accessor for a non-enumerable symbol slot carried directly
 * on an owned Three.js object or handle.
 *
 * The accessor stores only an immutable `symbol` key and retains zero runtime
 * entries at module scope. Because the slot is non-enumerable and symbol-keyed,
 * `Object3D.copy()` / `Material.copy()` (`JSON.parse(JSON.stringify(userData))`),
 * `Object.keys()`, and shallow spreads never serialize or leak it, and garbage
 * collection remains tied strictly to the owning object.
 */
export function createSymbolSlot<Key extends object, Value>(
  name: string,
): ISymbolSlot<Key, Value> {
  const key: symbol = Symbol(name);
  return {
    get: (target: Key): Value | undefined =>
      Object.prototype.hasOwnProperty.call(target, key)
        ? (target as Record<symbol, Value>)[key]
        : undefined,
    has: (target: Key): boolean =>
      Object.prototype.hasOwnProperty.call(target, key),
    set: (target: Key, value: Value): void => {
      Object.defineProperty(target, key, {
        value,
        configurable: true,
        writable: true,
        enumerable: false,
      });
    },
    delete: (target: Key): boolean =>
      delete (target as Record<symbol, Value | undefined>)[key],
  };
}
