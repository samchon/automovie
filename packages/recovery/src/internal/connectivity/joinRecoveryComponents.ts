import { findRecoveryComponentRoot } from "./findRecoveryComponentRoot";

/** Join two components by rank; a tie keeps the root of the first. */
export function joinRecoveryComponents(
  parent: number[] | Int32Array,
  rank: number[] | Uint8Array,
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
