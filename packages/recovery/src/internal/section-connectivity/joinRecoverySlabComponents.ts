import { findRecoveryComponentRoot } from "../connectivity/findRecoveryComponentRoot";

/** Join active slab components by rank, keeping the first root on a tie. */
export function joinRecoverySlabComponents(
  parent: Int32Array,
  rank: Uint8Array,
  a: number,
  b: number,
): void {
  let u: number = findRecoveryComponentRoot(parent, a),
    v: number = findRecoveryComponentRoot(parent, b);
  if (u === v) return;
  if (rank[u]! < rank[v]!) [u, v] = [v, u];
  parent[v] = u;
  if (rank[u] === rank[v]) rank[u] = rank[u]! + 1;
}
