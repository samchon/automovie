/** Find an initialized component root and compress the queried parent path. */
export function findRecoveryComponentRoot(
  parent: number[] | Int32Array,
  slot: number,
): number {
  let root: number = slot;
  while (parent[root] !== root) root = parent[root]!;
  while (parent[slot] !== slot) {
    const next: number = parent[slot]!;
    parent[slot] = root;
    slot = next;
  }
  return root;
}
