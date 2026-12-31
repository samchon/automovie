/** Count indexed reads of the original rows while a case assembles its statements. */
export function countRows(rows: readonly unknown[]): () => number {
  let count = 0;
  rows.forEach((row, index) => {
    Object.defineProperty(rows, index, { get() { ++count; return row; } });
  });
  return () => count;
}
