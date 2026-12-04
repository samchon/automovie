/** Find an active slab component and compress its parent path. */
export function findRecoverySlabComponent(parent: Int32Array, slot: number): number {
  let root: number = slot;
  while (parent[root] !== root) root = parent[root]!;
  while (parent[slot] !== slot) {
    const next: number = parent[slot]!;
    parent[slot] = root;
    slot = next;
  }
  return root;
}
