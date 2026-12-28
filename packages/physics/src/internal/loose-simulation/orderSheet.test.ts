import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { orderSheet } from "./orderSheet";

describe("orderSheet", (): void => {
  /** Build CSR rows/columns (columns scaled by 3, including diagonal) for an undirected graph. */
  function buildCsr(count: number, edges: readonly (readonly [number, number])[]): { readonly rows: Int32Array; readonly columns: Int32Array } {
    const adj: Set<number>[] = Array.from({ length: count }, (_, i) => new Set([i]));
    for (const [a, b] of edges) {
      adj[a]!.add(b);
      adj[b]!.add(a);
    }
    const rows: Int32Array = new Int32Array(count + 1);
    const cols: number[] = [];
    for (let i: number = 0; i < count; ++i) {
      rows[i] = cols.length;
      for (const n of [...adj[i]!].sort((x, y) => x - y)) cols.push(3 * n);
    }
    rows[count] = cols.length;
    return { rows, columns: Int32Array.from(cols) };
  }

  test("produces exact minimum-degree ordering with lowest-index tie-breaking on a path and star", (): void => {
    // Path 0-1-2-3-4: endpoints 0 and 4 have degree 1; lowest index 0 goes first, then 1 (becomes deg 1), etc.
    const path = buildCsr(5, [[0, 1], [1, 2], [2, 3], [3, 4]]);
    assert.deepEqual(Array.from(orderSheet(path.rows, path.columns)), [0, 1, 2, 3, 4]);

    // Star centered at 0 with leaves 1..4: leaves 1, 2, 3 have degree 1; then 0 and 4 both have degree 1, so lowest index 0 goes before 4.
    const star = buildCsr(5, [[0, 1], [0, 2], [0, 3], [0, 4]]);
    assert.deepEqual(Array.from(orderSheet(star.rows, star.columns)), [1, 2, 3, 0, 4]);
  });
});
