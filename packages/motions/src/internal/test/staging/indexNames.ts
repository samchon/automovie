/** Resolve the first occurrence of each name, reading only as far as a lookup requires. */
export function indexNames<T>(entries: readonly T[], name: (entry: T) => string): (key: string) => number {
  const found = new Map<string, number>();
  let next = 0;
  return (key) => {
    const known = found.get(key);
    if (known !== undefined) return known;
    while (next < entries.length) {
      const index = next++;
      const id = name(entries[index]!);
      if (!found.has(id)) found.set(id, index);
      if (id === key) return index;
    }
    return -1;
  };
}
