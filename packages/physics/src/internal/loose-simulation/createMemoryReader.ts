import type { IMemoryReader } from "./IMemoryReader";

/** Read a memory from its begin to its end. */
export function createMemoryReader(memory: Float64Array): IMemoryReader {
  let at: number = 0;
  let whole: boolean = true;
  function take(length: number): Float64Array {
    if (!Number.isInteger(length) || length < 0 || at + length > memory.length) {
      whole = false;
      return memory.subarray(0, 0);
    }
    at += length;
    return memory.subarray(at - length, at);
  }
  function rows(width: number): readonly Float64Array[] {
    // Without a count nothing follows that could be read.
    const [count]: ArrayLike<number> & Iterable<number> = take(1);
    if (!Number.isInteger(count) || count < 0) {
      whole = false;
      return [];
    }
    const all: Float64Array = take(width * count);
    return Array.from({ length: all.length / width }, (_, row) =>
      all.subarray(width * row, width * (row + 1)),
    );
  }
  return { take, rows, fits: () => whole && at === memory.length };
}
