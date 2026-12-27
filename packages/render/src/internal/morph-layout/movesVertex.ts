/** Whether the triple at an entry of a list of changes is not zero. */
export function movesVertex(
  changes: ArrayLike<number> | null,
  entry: number,
): boolean {
  if (changes === null) return false;
  const at: number = 3 * entry;
  return changes[at] !== 0 || changes[at + 1] !== 0 || changes[at + 2] !== 0;
}
