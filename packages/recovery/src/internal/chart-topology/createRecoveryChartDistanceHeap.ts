/** Queue chart vertices by path length and then by their original physical key. */
export function createRecoveryChartDistanceHeap(
  vertexKeys: readonly string[],
): {
  size: () => number;
  push: (vertex: number, distance: number) => void;
  pop: () => IRecoveryChartDistanceHeapEntry;
} {
  const entries: IRecoveryChartDistanceHeapEntry[] = [];
  function earlier(
    a: IRecoveryChartDistanceHeapEntry,
    b: IRecoveryChartDistanceHeapEntry,
  ): boolean {
    return (
      a.distance < b.distance ||
      (a.distance === b.distance &&
        vertexKeys[a.vertex]! < vertexKeys[b.vertex]!)
    );
  }
  function push(vertex: number, distance: number): void {
    entries.push({ vertex, distance });
    let child: number = entries.length - 1;
    while (child > 0) {
      const parent: number = (child - 1) >> 1;
      if (!earlier(entries[child]!, entries[parent]!)) break;
      [entries[child], entries[parent]] = [entries[parent]!, entries[child]!];
      child = parent;
    }
  }
  /** Remove the first entry from a nonempty queue. */
  function pop(): IRecoveryChartDistanceHeapEntry {
    const result: IRecoveryChartDistanceHeapEntry = entries[0]!,
      last: IRecoveryChartDistanceHeapEntry = entries.pop()!;
    if (entries.length) {
      entries[0] = last;
      let parent: number = 0;
      for (;;) {
        let child: number = 2 * parent + 1;
        if (child >= entries.length) break;
        if (
          child + 1 < entries.length &&
          earlier(entries[child + 1]!, entries[child]!)
        )
          child++;
        if (!earlier(entries[child]!, entries[parent]!)) break;
        [entries[parent], entries[child]] = [entries[child]!, entries[parent]!];
        parent = child;
      }
    }
    return result;
  }
  return { size: (): number => entries.length, push, pop };
}

/** A proposed shortest-path distance for one source vertex. */
interface IRecoveryChartDistanceHeapEntry {
  vertex: number;
  distance: number;
}
