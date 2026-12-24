import type { ITupleMap } from "./ITupleMap";
import type { ITupleMapNode } from "./ITupleMapNode";

/** Create an empty map that finds a key by following its parts. */
export function createTupleMap<V>(): ITupleMap<V> {
  const root: ITupleMapNode = { children: new Map() };
  const values: V[] = [];
  return {
    get: (key: ITupleMap.Key): V | undefined => {
      let node: ITupleMapNode | undefined = root;
      for (const part of key) {
        node = node.children.get(part);
        if (node === undefined) return undefined;
      }
      return node.index === undefined ? undefined : values[node.index];
    },
    set: (key: ITupleMap.Key, value: V): void => {
      let node: ITupleMapNode = root;
      for (const part of key) {
        let next: ITupleMapNode | undefined = node.children.get(part);
        if (next === undefined) {
          next = { children: new Map() };
          node.children.set(part, next);
        }
        node = next;
      }
      node.index ??= values.length;
      values[node.index] = value;
    },
    values: (): readonly V[] => values,
  };
}
