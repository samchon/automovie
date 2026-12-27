/**
 * Keep a reading for as long as consecutive placements use its input.
 * Only the current and preceding sets of inputs can remain resident.
 */
export function createFrameReadings<Key, Value>(): {
  begin(): void;
  get(key: Key): Value | undefined;
  set(key: Key, value: Value): void;
  clear(): void;
} {
  let prior: Map<Key, Value> = new Map();
  let current: Map<Key, Value> = new Map();
  return {
    begin(): void {
      prior.clear();
      const spare: Map<Key, Value> = prior;
      prior = current;
      current = spare;
    },
    get(key: Key): Value | undefined {
      const value: Value | undefined = current.get(key);
      if (value !== undefined) return value;
      const held: Value | undefined = prior.get(key);
      if (held !== undefined) current.set(key, held);
      return held;
    },
    set(key: Key, value: Value): void {
      current.set(key, value);
    },
    clear(): void {
      current.clear();
      prior.clear();
    },
  };
}
